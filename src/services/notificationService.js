import { Alert } from '../models/Alert.js';
import { getLocale } from '../locales/index.js';
import { getPairRate, getPreviousPairRate } from './currencyService.js';
import {
  formatDate,
  formatNumber,
  formatSmartRate,
  isUserBlockedError,
  sendConfiguredPhotoOrHtml,
  sendConfiguredSticker,
} from '../utils/telegram.js';
import { alertNotificationKeyboard } from '../keyboards/menus.js';
import { disableUserNotificationsByTelegramId } from './userService.js';

function isSameDay(dateA, dateB = new Date()) {
  if (!dateA) return false;
  const a = new Date(dateA);
  const b = new Date(dateB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Проверяет все активные уведомления пользователей для любых пар валют (UZS, USD, EUR, RUB).
 */
export async function processAlertsForRates(bot, ratesData) {
  if (!ratesData || !ratesData.rates || ratesData.isStale) {
    return { checked: 0, sent: 0 };
  }

  const rawAlerts = await Alert.find({ enabled: true }).populate('user_id').lean();
  const alerts = rawAlerts.filter(
    (a) =>
      a.user_id &&
      a.user_id.notifications_enabled === true &&
      a.user_id.registration_step === 'completed'
  );

  let sentCount = 0;

  for (const alert of alerts) {
    const user = alert.user_id;
    const baseCurrency = alert.currency;
    const quoteCurrency = alert.quote_currency || 'UZS';
    const currentRate = getPairRate(baseCurrency, quoteCurrency, ratesData.rates);
    if (currentRate === null) continue;

    const rateDate = ratesData.rateDate;
    const prevProcessedRate =
      alert.last_processed_rate !== null && alert.last_processed_rate !== undefined
        ? Number(alert.last_processed_rate)
        : null;
    const fallbackPrev = getPreviousPairRate(baseCurrency, quoteCurrency, ratesData.rates);
    const basePrevRate = prevProcessedRate !== null ? prevProcessedRate : fallbackPrev;

    let shouldNotify = false;
    let nextTargetCrossed = Boolean(alert.target_crossed);
    let notificationKind = 'growth';

    if (alert.alert_type === 'target') {
      const target = Number(alert.target_rate);
      const conditionMet =
        (alert.condition === 'gte' && currentRate >= target) ||
        (alert.condition === 'lte' && currentRate <= target);

      if (conditionMet) {
        if (!alert.target_crossed) {
          shouldNotify = true;
          nextTargetCrossed = true;
          notificationKind = 'target';
        } else if (alert.frequency === 'daily' && !isSameDay(alert.last_triggered_at)) {
          shouldNotify = true;
          notificationKind = 'target';
        }
      } else if (alert.target_crossed) {
        nextTargetCrossed = false;
      }
    } else {
      const alreadyProcessedSameState =
        alert.last_processed_date === rateDate &&
        prevProcessedRate !== null &&
        Math.abs(prevProcessedRate - currentRate) < 1e-8;

      const blockedByDailyLimit =
        alert.frequency === 'daily' && isSameDay(alert.last_triggered_at);

      if (!alreadyProcessedSameState && !blockedByDailyLimit && basePrevRate !== null) {
        const diff = currentRate - basePrevRate;

        if (alert.alert_type === 'increase' && diff > 1e-8) {
          shouldNotify = true;
          notificationKind = 'growth';
        } else if (alert.alert_type === 'decrease' && diff < -1e-8) {
          shouldNotify = true;
          notificationKind = 'decline';
        } else if (alert.alert_type === 'any' && Math.abs(diff) > 1e-8) {
          shouldNotify = true;
          notificationKind = diff > 0 ? 'growth' : 'decline';
        }
      }
    }

    if (shouldNotify) {
      const delivered = await sendAlertMessage(
        bot,
        {
          ...alert,
          quote_currency: quoteCurrency,
          telegram_id: user.telegram_id,
          language: user.language,
        },
        { rate: currentRate, rateDate },
        basePrevRate,
        notificationKind
      );
      if (delivered) {
        sentCount += 1;
      }

      await Alert.updateOne(
        { _id: alert._id },
        {
          $set: {
            last_triggered_at: new Date(),
            last_processed_rate: currentRate,
            last_processed_date: rateDate,
            target_crossed: nextTargetCrossed,
          },
        }
      );
    } else if (
      prevProcessedRate === null ||
      Math.abs(prevProcessedRate - currentRate) > 1e-8 ||
      alert.last_processed_date !== rateDate ||
      nextTargetCrossed !== Boolean(alert.target_crossed)
    ) {
      await Alert.updateOne(
        { _id: alert._id },
        {
          $set: {
            last_processed_rate: currentRate,
            last_processed_date: rateDate,
            target_crossed: nextTargetCrossed,
          },
        }
      );
    }
  }

  return { checked: alerts.length, sent: sentCount };
}

async function sendAlertMessage(bot, alert, rateInfo, prevRate, kind) {
  const lang = alert.language || 'ru';
  const t = getLocale(lang);
  const baseCcy = t.currencies[alert.currency];
  const quoteCcy = t.currencies[alert.quote_currency || 'UZS'];
  const currentRate = Number(rateInfo.rate);
  const referenceRate = prevRate !== null ? Number(prevRate) : currentRate;
  const diff = currentRate - referenceRate;
  const diffPercent =
    referenceRate > 0 ? Number(((diff / referenceRate) * 100).toFixed(2)) : 0;

  const isPositive = diff >= 0;
  const sign = diff > 0 ? '+' : '';
  const pairTitle = `${baseCcy.code}/${quoteCcy.code}`;

  let title;
  if (kind === 'target') {
    title = t.alerts.notification.targetTitle(pairTitle);
  } else if (kind === 'decline') {
    title = t.alerts.notification.declineTitle(pairTitle);
  } else {
    title = t.alerts.notification.growthTitle(pairTitle);
  }

  const lines = [
    title,
    '',
    '━━━━━━━━━━━━━━━━━━',
    `${baseCcy.flag} <b>1 ${baseCcy.code} → ${quoteCcy.flag} ${quoteCcy.code}</b>`,
    '━━━━━━━━━━━━━━━━━━',
    '',
  ];

  if (kind === 'target') {
    const condText = t.alerts.conditions[alert.condition] || '';
    lines.push(
      `🎯 ${t.alerts.notification.targetRate}: <b>${formatSmartRate(alert.target_rate)} ${quoteCcy.code}</b> (${condText})`
    );
    lines.push(
      `💰 ${t.alerts.notification.newRate}: <b>${formatSmartRate(currentRate)} ${quoteCcy.code}</b>`
    );
  } else {
    lines.push(
      `▫️ ${t.alerts.notification.prevRate}: <b>${formatSmartRate(referenceRate)} ${quoteCcy.code}</b>`
    );
    lines.push(
      `▫️ ${t.alerts.notification.newRate}: <b>${formatSmartRate(currentRate)} ${quoteCcy.code}</b>`
    );
  }

  lines.push('');
  lines.push(
    `${isPositive ? '🟢' : '🔴'} ${t.alerts.notification.diff}: <b>${sign}${formatSmartRate(diff)} ${quoteCcy.code}</b>`
  );
  lines.push(
    `${isPositive ? '📈' : '📉'} ${t.alerts.notification.diffPercent}: <b>${sign}${formatNumber(diffPercent, 2)}%</b>`
  );
  lines.push('');
  lines.push(`📅 ${t.alerts.notification.date}: <b>${formatDate(rateInfo.rateDate)}</b>`);
  lines.push('━━━━━━━━━━━━━━━━━━');

  const html = lines.join('\n');
  const stickerKey = kind === 'decline' ? 'decline' : 'growth';
  const imageKey = kind === 'decline' ? 'decline' : 'growth';

  try {
    await sendConfiguredSticker(bot.telegram, alert.telegram_id, stickerKey);
    await sendConfiguredPhotoOrHtml(
      bot.telegram,
      alert.telegram_id,
      imageKey,
      html,
      alertNotificationKeyboard(lang, alert.currency)
    );
    return true;
  } catch (err) {
    if (isUserBlockedError(err)) {
      console.warn(
        `[NotificationService] Пользователь ${alert.telegram_id} заблокировал бота. Отключаю уведомления.`
      );
      await disableUserNotificationsByTelegramId(alert.telegram_id);
      return false;
    }
    console.error(
      `[NotificationService] Ошибка отправки уведомления пользователю ${alert.telegram_id}:`,
      err.message
    );
    return false;
  }
}
