import express from 'express';
import dotenv from 'dotenv';
import {
  checkDatabaseConnection,
  closeDatabase,
  connectDatabase,
} from './config/database.js';
import { createBot } from './bot.js';
import { getRateCheckerStatus, startRateChecker, stopRateChecker } from './jobs/rateChecker.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN;
const WEBHOOK_DOMAIN = (
  process.env.WEBHOOK_DOMAIN ||
  process.env.RENDER_EXTERNAL_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');
const WEBHOOK_PATH = '/telegram-webhook';

const app = express();
app.use(express.json());

let botInstance = null;
let botOnline = false;
let botMode = 'polling';

app.get('/', (req, res) => {
  res.json({
    service: 'Currency Alert Bot',
    status: 'running',
    mode: botMode,
    botOnline,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', async (req, res) => {
  const db = await checkDatabaseConnection();
  const statusCode = db.ok && botOnline ? 200 : 503;

  res.status(statusCode).json({
    status: statusCode === 200 ? 'ok' : 'degraded',
    bot: { online: botOnline, mode: botMode },
    database: db,
    rateChecker: getRateCheckerStatus(),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

async function bootstrap() {
  // 1. Подключаемся к MongoDB
  await connectDatabase();
  console.log('[Server] Подключение к MongoDB успешно установлено.');

  // 2. Создаём экземпляр Telegram-бота
  botInstance = createBot(BOT_TOKEN);

  // 3. На Render используем Webhook (через RENDER_EXTERNAL_URL), локально — Long Polling
  if (WEBHOOK_DOMAIN) {
    botMode = 'webhook';
    const webhookMiddleware = await botInstance.createWebhook({
      domain: WEBHOOK_DOMAIN,
      path: WEBHOOK_PATH,
    });
    app.use(webhookMiddleware);
    botOnline = true;
    console.log(`[Bot] Webhook установлен: ${WEBHOOK_DOMAIN}${WEBHOOK_PATH}`);
  }

  // 4. Запускаем Express сервер (слушаем 0.0.0.0 для Render)
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Express сервер запущен на порту ${PORT} (/health)`);
  });

  // 5. Если Webhook не задан (локальный запуск) — запускаем Long Polling
  if (!WEBHOOK_DOMAIN) {
    botMode = 'polling';
    await botInstance.telegram.deleteWebhook({ drop_pending_updates: false });
    botInstance
      .launch({}, () => {
        botOnline = true;
        console.log('[Bot] Currency Alert Bot запущен в режиме Long Polling!');
      })
      .catch((err) => {
        botOnline = false;
        console.error('[Bot] Ошибка работы Long Polling:', err.message);
      });
  }

  // 6. Запускаем фоновую проверку курсов (node-cron)
  startRateChecker(botInstance);

  // 7. Корректное завершение работы (graceful shutdown)
  const shutdown = async (signal) => {
    console.log(`\n[Server] Получен сигнал ${signal}. Завершение работы...`);
    botOnline = false;
    stopRateChecker();
    try {
      if (botInstance && botMode === 'polling') {
        botInstance.stop(signal);
      }
    } catch {
      // ignore
    }
    server.close(async () => {
      await closeDatabase();
      console.log('[Server] Все соединения закрыты. До свидания!');
      process.exit(0);
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[Server] Критическая ошибка запуска:', err.message);
  process.exit(1);
});
