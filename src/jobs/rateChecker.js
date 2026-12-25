import cron from 'node-cron';
import { fetchAndStoreLatestRates } from '../services/currencyService.js';
import { processAlertsForRates } from '../services/notificationService.js';

let isRunning = false;
let cronTask = null;
let lastCheckStatus = {
  lastRunAt: null,
  lastSuccessAt: null,
  lastError: null,
  lastAlertsSent: 0,
};

export function getRateCheckerStatus() {
  return { ...lastCheckStatus, isRunning };
}

/**
 * Выполняет один централизованный цикл проверки курсов и отправки уведомлений.
 */
export async function runRateCheckCycle(bot) {
  if (isRunning) {
    console.log('[RateChecker] Предыдущая проверка ещё выполняется, пропуск.');
    return;
  }

  isRunning = true;
  lastCheckStatus.lastRunAt = new Date().toISOString();

  try {
    const ratesData = await fetchAndStoreLatestRates();
    const { checked, sent } = await processAlertsForRates(bot, ratesData);

    lastCheckStatus.lastSuccessAt = new Date().toISOString();
    lastCheckStatus.lastError = null;
    lastCheckStatus.lastAlertsSent = sent;

    console.log(
      `[RateChecker] Проверка завершена. Дата курса: ${ratesData.rateDate}. Проверено правил: ${checked}, отправлено уведомлений: ${sent}.`
    );
  } catch (err) {
    lastCheckStatus.lastError = err.message;
    console.error('[RateChecker] Ошибка фоновой проверки курсов:', err.message);
  } finally {
    isRunning = false;
  }
}

/**
 * Запускает cron-задачу для регулярной проверки курсов валют.
 */
export function startRateChecker(bot) {
  const schedule = process.env.RATE_CHECK_CRON || '*/30 * * * *';
  const timezone = process.env.TZ || 'Asia/Tashkent';

  if (!cron.validate(schedule)) {
    throw new Error(`Некорректное cron-выражение RATE_CHECK_CRON: "${schedule}"`);
  }

  // Первичная проверка сразу после запуска сервера
  runRateCheckCycle(bot);

  cronTask = cron.schedule(
    schedule,
    () => {
      runRateCheckCycle(bot);
    },
    { timezone }
  );

  console.log(`[RateChecker] Cron запущен с расписанием "${schedule}" (${timezone}).`);
  return cronTask;
}

export function stopRateChecker() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
}
