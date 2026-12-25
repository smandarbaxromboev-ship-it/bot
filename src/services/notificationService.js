import { Alert } from '../models/Alert.js';
import { getLocale } from '../locales/index.js';
import {
  formatDate,
  formatNumber,
  isUserBlockedError,
  sendConfiguredPhotoOrHtml,
  sendConfiguredSticker,
} from '../utils/telegram.js';
import { alertNotificationKeyboard } from '../keyboards/menus.js';
import { disableUserNotificationsByTelegramId } from './userService.js';

/**
 * Проверяет, совпадает ли календарная дата timestamp с сегодняшним днём.
 */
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
 * Проверяет все активные уведомления пользователей на основе централизованно
 * загруженных курсов и отправляет сообщения только при реальном срабатывании.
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
    const rateInfo = ratesData.rates[alert.currency];
    if (!rateInfo) continue;

    const currentRate = Number(rateInfo.rate);
    const rateDate = rateInfo.rateDate;
    const prevProcessedRate =
      alert.last_processed_rate !== null && alert.last_processed_rate !== undefined
        ? Number(alert.last_processed_rate)
        : null;
    const basePrevRate = prevProcessedRate !== null ? prevProcessedRate : rateInfo.previousRate;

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
        prevProcessedRate === currentRate;

      const blockedByDailyLimit =
        alert.frequency === 'daily' && isSameDay(alert.last_triggered_at);

      if (!alreadyProcessedSameState && !blockedByDailyLimit && basePrevRate !== null) {
        const diff = Number((currentRate - basePrevRate).toFixed(4));

        if (alert.alert_type === 'increase' && diff > 0) {
          shouldNotify = true;
          notificationKind = 'growth';
        } else if (alert.alert_type === 'decrease' && diff < 0) {
          shouldNotify = true;
          notificationKind = 'decline';
        } else if (alert.alert_type === 'any' && diff !== 0) {
          shouldNotify = true;
          notificationKind = diff > 0 ? 'growth' : 'decline';
        }
      }
    }

    if (shouldNotify) {
      const delivered = await sendAlertMessage(
        bot,
        { ...alert, telegram_id: user.telegram_id, language: user.language },
        rateInfo,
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
      prevProcessedRate !== currentRate ||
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

/**
 * Формирует и отправляет красивое уведомление пользователю.
 */
async function sendAlertMessage(bot, alert, rateInfo, prevRate, kind) {
  const lang = alert.language || 'ru';
  const t = getLocale(lang);
  const ccy = t.currencies[alert.currency];
  const currentRate = Number(rateInfo.rate);
  const referenceRate = prevRate !== null ? Number(prevRate) : currentRate;
  const diff = Number((currentRate - referenceRate).toFixed(4));
  const diffPercent =
    referenceRate > 0 ? Number(((diff / referenceRate) * 100).toFixed(2)) : 0;

  const isPositive = diff >= 0;
  const sign = diff > 0 ? '+' : '';

  let title;
  if (kind === 'target') {
    title = t.alerts.notification.targetTitle(ccy.name);
  } else if (kind === 'decline') {
    title = t.alerts.notification.declineTitle(ccy.name);
  } else {
    title = t.alerts.notification.growthTitle(ccy.name);
  }

  const lines = [
    title,
    '',
    '━━━━━━━━━━━━━━━━━━',
    `${ccy.flag} <b>${ccy.code} / UZS</b>`,
    '━━━━━━━━━━━━━━━━━━',
    '',
  ];

  if (kind === 'target') {
    const condText = t.alerts.conditions[alert.condition] || '';
    lines.push(
      `🎯 ${t.alerts.notification.targetRate}: <b>${formatNumber(alert.target_rate, 2)} UZS</b> (${condText})`
    );
    lines.push(`💰 ${t.alerts.notification.newRate}: <b>${formatNumber(currentRate, 2)} UZS</b>`);
  } else {
    lines.push(
      `▫️ ${t.alerts.notification.prevRate}: <b>${formatNumber(referenceRate, 2)} UZS</b>`
    );
    lines.push(`▫️ ${t.alerts.notification.newRate}: <b>${formatNumber(currentRate, 2)} UZS</b>`);
  }

  lines.push('');
  lines.push(
    `${isPositive ? '🟢' : '🔴'} ${t.alerts.notification.diff}: <b>${sign}${formatNumber(diff, 2)} UZS</b>`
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
