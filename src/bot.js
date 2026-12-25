import { Telegraf } from 'telegraf';
import { getLocale, SUPPORTED_LANGUAGES } from './locales/index.js';
import { findUserByTelegramId } from './services/userService.js';
import {
  registerStartHandlers,
  showAllRates,
  showMainMenu,
} from './handlers/start.js';
import {
  handleRegistrationNameInput,
  registerRegistrationHandlers,
} from './handlers/registration.js';
import {
  handleConverterAmountInput,
  registerConverterHandlers,
  showConverterMenu,
} from './handlers/converter.js';
import {
  handleAlertTargetInput,
  registerAlertsHandlers,
  showAlertsMenu,
} from './handlers/alerts.js';
import {
  registerHistoryHandlers,
  showHistoryMenu,
} from './handlers/history.js';
import {
  handleSettingsNameInput,
  registerSettingsHandlers,
  showSettingsMenu,
} from './handlers/settings.js';
import {
  escapeHtml,
  isUserBlockedError,
  safeReplyHtml,
} from './utils/telegram.js';

/**
 * Сопоставляет текст нажатой Reply-кнопки на любом из 3 языков с действием меню.
 */
function matchReplyButtonAction(text) {
  const trimmed = String(text || '').trim();
  for (const lang of SUPPORTED_LANGUAGES) {
    const b = getLocale(lang).buttons;
    if (trimmed === b.converter) return 'converter';
    if (trimmed === b.allRates) return 'rates';
    if (trimmed === b.alerts) return 'alerts';
    if (trimmed === b.history) return 'history';
    if (trimmed === b.settings) return 'settings';
    if (trimmed === b.mainMenu) return 'main';
  }
  return null;
}

/**
 * Создаёт и настраивает экземпляр Telegraf-бота.
 */
export function createBot(token) {
  if (!token) {
    throw new Error('BOT_TOKEN не задан в файле .env');
  }

  const bot = new Telegraf(token);

  // Глобальная обработка ошибок Telegraf
  bot.catch(async (err, ctx) => {
    if (isUserBlockedError(err)) {
      console.warn(`[Bot] Пользователь ${ctx.from?.id} заблокировал бота.`);
      return;
    }

    console.error('[Bot] Необработанная ошибка:', err);
    try {
      const user = ctx.from?.id ? await findUserByTelegramId(ctx.from.id).catch(() => null) : null;
      const t = getLocale(user?.language || 'ru');
      const isDbError = /ECONNREFUSED|database|mongo|mongoose|timeout/i.test(err.message || '');
      await safeReplyHtml(ctx, isDbError ? t.errors.dbUnavailable : t.errors.generic);
    } catch {
      // Игнорируем ошибку при отправке сообщения об ошибке
    }
  });

  // Регистрация всех модулей обработчиков
  registerStartHandlers(bot);
  registerRegistrationHandlers(bot);
  registerConverterHandlers(bot);
  registerAlertsHandlers(bot);
  registerHistoryHandlers(bot);
  registerSettingsHandlers(bot);

  // Вспомогательный обработчик стикеров: возвращает file_id для настройки assets/stickers/stickerIds.js
  bot.on('sticker', async (ctx) => {
    const fileId = ctx.message?.sticker?.file_id;
    if (!fileId) return;
    const user = await findUserByTelegramId(ctx.from.id).catch(() => null);
    const t = getLocale(user?.language || 'ru');
    await safeReplyHtml(ctx, t.stickerHelper(escapeHtml(fileId)));
  });

  // Единый роутер текстовых сообщений (регистрация, ввод сумм, целевого курса, имени и Reply-кнопок)
  bot.on('text', async (ctx) => {
    const text = ctx.message.text;
    if (text.startsWith('/')) return;

    const telegramId = ctx.from.id;
    const user = await findUserByTelegramId(telegramId);

    if (!user) {
      await safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
      return;
    }

    // Шаг 3 регистрации: ожидание имени пользователя
    if (user.registration_step === 'name') {
      await handleRegistrationNameInput(ctx, user, text);
      return;
    }

    if (user.registration_step !== 'completed') {
      await safeReplyHtml(ctx, getLocale(user.language || 'ru').errors.notRegistered);
      return;
    }

    // Проверка нажатия кнопок Reply-клавиатуры
    const replyAction = matchReplyButtonAction(text);
    if (replyAction) {
      switch (replyAction) {
        case 'converter':
          return showConverterMenu(ctx, user);
        case 'rates':
          return showAllRates(ctx, user, { forceRefresh: false });
        case 'alerts':
          return showAlertsMenu(ctx, user);
        case 'history':
          return showHistoryMenu(ctx, user);
        case 'settings':
          return showSettingsMenu(ctx, user);
        case 'main':
          return showMainMenu(ctx, user);
      }
    }

    // Обработка активных пошаговых состояний ввода (хранятся в PostgreSQL)
    const state = user.session_state;
    if (state?.action === 'converter_amount') {
      await handleConverterAmountInput(ctx, user, text);
      return;
    }

    if (state?.action === 'alert_target_rate') {
      await handleAlertTargetInput(ctx, user, text);
      return;
    }

    if (state?.action === 'settings_name') {
      await handleSettingsNameInput(ctx, user, text);
      return;
    }

    // Если пользователь отправил произвольный текст вне сценария — показываем главное меню
    await showMainMenu(ctx, user);
  });

  return bot;
}
