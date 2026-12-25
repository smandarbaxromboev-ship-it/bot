import { getCurrencyFullLabel, getLocale, TRACKED_CURRENCIES } from '../locales/index.js';
import {
  clearSessionState,
  countActiveAlerts,
  createAlert,
  deleteAlert,
  disableAllAlertsForUser,
  findUserByTelegramId,
  getUserAlerts,
  setNotificationsEnabled,
  setSessionState,
  toggleAlert,
} from '../services/userService.js';
import { getLatestRates } from '../services/currencyService.js';
import {
  alertConditionKeyboard,
  alertFrequencyKeyboard,
  alertsListKeyboard,
  alertsMainKeyboard,
  alertTypeKeyboard,
  cancelInputKeyboard,
  trackedCurrencyKeyboard,
} from '../keyboards/menus.js';
import { parsePositiveAmount } from './converter.js';
import {
  formatNumber,
  safeAnswerCbQuery,
  safeEditOrReplyHtml,
  safeReplyHtml,
  sendConfiguredSticker,
} from '../utils/telegram.js';

/**
 * Формирует читаемое описание правила уведомления.
 */
function buildAlertSummary(lang, { currency, alertType, targetRate, condition, frequency }) {
  const t = getLocale(lang);
  const ccyLabel = getCurrencyFullLabel(lang, currency);
  const typeLabel = t.alerts.types[alertType] || alertType;
  const lines = [`💱 ${ccyLabel}`, `🔔 ${typeLabel}`];

  if (alertType === 'target' && targetRate && condition) {
    const condLabel = t.alerts.conditions[condition] || condition;
    lines.push(`🎯 ${condLabel}: <b>${formatNumber(targetRate, 2)} UZS</b>`);
  }

  if (frequency) {
    const freqLabel = t.alerts.frequencies[frequency] || frequency;
    lines.push(`⏱ ${freqLabel}`);
  }

  return lines.join('\n');
}

/**
 * Показывает главное меню уведомлений.
 */
export async function showAlertsMenu(ctx, user) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  await clearSessionState(user.telegram_id);

  const count = await countActiveAlerts(user.id);
  const html = t.alerts.menuTitle(Boolean(user.notifications_enabled), count);
  return safeEditOrReplyHtml(ctx, html, alertsMainKeyboard(lang));
}

/**
 * Показывает список всех уведомлений пользователя с управлением.
 */
export async function showAlertsList(ctx, user) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  await clearSessionState(user.telegram_id);

  const alerts = await getUserAlerts(user.id);
  if (alerts.length === 0) {
    return safeEditOrReplyHtml(ctx, t.alerts.listEmpty, alertsListKeyboard(lang, []));
  }

  const lines = [t.alerts.listHeader];
  alerts.forEach((a, idx) => {
    const ccy = t.currencies[a.currency];
    const status = a.enabled ? '🟢' : '⏸';
    const typeText = t.alerts.types[a.alert_type] || a.alert_type;
    const freqText = t.alerts.frequencies[a.frequency] || a.frequency;

    let detail = `${idx + 1}. ${status} <b>${ccy.flag} ${a.currency}</b> — ${typeText}`;
    if (a.alert_type === 'target') {
      const condText = t.alerts.conditions[a.condition] || '';
      detail += ` (${condText} <b>${formatNumber(a.target_rate, 2)} UZS</b>)`;
    }
    detail += `\n     <i>⏱ ${freqText}</i>`;
    lines.push(detail);
  });

  lines.push('\n━━━━━━━━━━━━━━━━━━');
  return safeEditOrReplyHtml(ctx, lines.join('\n'), alertsListKeyboard(lang, alerts));
}

/**
 * Обрабатывает ввод целевого курса для уведомления типа target.
 */
export async function handleAlertTargetInput(ctx, user, text) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  const state = user.session_state;

  if (!state || state.action !== 'alert_target_rate') return false;

  const targetRate = parsePositiveAmount(text);
  if (targetRate === null) {
    await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'error');
    await safeReplyHtml(
      ctx,
      t.alerts.invalidTarget,
      cancelInputKeyboard(lang, `alert:type:${state.currency}:target`)
    );
    return true;
  }

  const nextState = {
    action: 'alert_draft',
    currency: state.currency,
    alertType: 'target',
    condition: state.condition,
    targetRate,
  };
  await setSessionState(user.telegram_id, nextState);

  const summary = buildAlertSummary(lang, nextState);
  await safeReplyHtml(
    ctx,
    t.alerts.chooseFrequency(summary),
    alertFrequencyKeyboard(lang, `alert:cond:${state.currency}:${state.condition}`)
  );
  return true;
}

/**
 * Регистрирует все обработчики уведомлений.
 */
export function registerAlertsHandlers(bot) {
  bot.action('menu:alerts', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showAlertsMenu(ctx, user);
  });

  bot.action('alert:enable', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    await setNotificationsEnabled(user.telegram_id, true);
    const lang = user.language || 'ru';
    const t = getLocale(lang);

    await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'alert');
    return safeEditOrReplyHtml(
      ctx,
      t.alerts.enabledSuccess,
      trackedCurrencyKeyboard(lang, 'alert:ccy', 'menu:alerts')
    );
  });

  bot.action('alert:disable', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    await disableAllAlertsForUser(user.id);
    await clearSessionState(user.telegram_id);

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    return safeEditOrReplyHtml(ctx, t.alerts.disabledSuccess, alertsMainKeyboard(lang));
  });

  bot.action('alert:add', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    await clearSessionState(user.telegram_id);
    return safeEditOrReplyHtml(
      ctx,
      t.alerts.chooseCurrency,
      trackedCurrencyKeyboard(lang, 'alert:ccy', 'menu:alerts')
    );
  });

  bot.action('alert:list', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;
    return showAlertsList(ctx, user);
  });

  bot.action(/^alert:ccy:(USD|EUR|RUB)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const currency = ctx.match[1];
    if (!TRACKED_CURRENCIES.includes(currency)) return;

    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    await clearSessionState(user.telegram_id);

    const ccyLabel = getCurrencyFullLabel(lang, currency);
    return safeEditOrReplyHtml(ctx, t.alerts.chooseType(ccyLabel), alertTypeKeyboard(lang, currency));
  });

  bot.action(/^alert:type:(USD|EUR|RUB):(increase|decrease|any|target)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const [, currency, alertType] = ctx.match;
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);

    if (alertType === 'target') {
      const ccyLabel = getCurrencyFullLabel(lang, currency);
      return safeEditOrReplyHtml(
        ctx,
        t.alerts.chooseCondition(ccyLabel),
        alertConditionKeyboard(lang, currency)
      );
    }

    const draft = { action: 'alert_draft', currency, alertType };
    await setSessionState(user.telegram_id, draft);

    const summary = buildAlertSummary(lang, draft);
    return safeEditOrReplyHtml(
      ctx,
      t.alerts.chooseFrequency(summary),
      alertFrequencyKeyboard(lang, `alert:ccy:${currency}`)
    );
  });

  bot.action(/^alert:cond:(USD|EUR|RUB):(gte|lte)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const [, currency, condition] = ctx.match;
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);

    await setSessionState(user.telegram_id, {
      action: 'alert_target_rate',
      currency,
      condition,
    });

    const ratesData = await getLatestRates({ forceRefresh: false });
    const currentRate = ratesData?.rates?.[currency]?.rate
      ? formatNumber(ratesData.rates[currency].rate, 2)
      : null;

    const ccyLabel = getCurrencyFullLabel(lang, currency);
    const condText = t.alerts.conditions[condition];

    return safeEditOrReplyHtml(
      ctx,
      t.alerts.enterTarget(ccyLabel, currentRate, condText),
      cancelInputKeyboard(lang, `alert:type:${currency}:target`)
    );
  });

  bot.action(/^alert:freq:(on_change|daily|threshold_only)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const frequency = ctx.match[1];
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    const draft = user.session_state;

    if (!draft || draft.action !== 'alert_draft') {
      return showAlertsMenu(ctx, user);
    }

    // Получаем текущий курс, чтобы сохранить отправную точку и избежать ложного срабатывания
    const ratesData = await getLatestRates({ forceRefresh: false });
    const currentRateInfo = ratesData?.rates?.[draft.currency] || null;

    await setNotificationsEnabled(user.telegram_id, true);
    await createAlert({
      userId: user.id,
      currency: draft.currency,
      alertType: draft.alertType,
      targetRate: draft.targetRate || null,
      condition: draft.condition || null,
      frequency,
      lastProcessedRate: currentRateInfo ? currentRateInfo.rate : null,
      lastProcessedDate: currentRateInfo ? currentRateInfo.rateDate : null,
    });
    await clearSessionState(user.telegram_id);

    const summary = buildAlertSummary(lang, { ...draft, frequency });
    await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'alert');
    return safeEditOrReplyHtml(ctx, t.alerts.saved(summary), alertsMainKeyboard(lang));
  });

  bot.action(/^alert:toggle:([a-fA-F0-9]{24})$/, async (ctx) => {
    const alertId = ctx.match[1];
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      await safeAnswerCbQuery(ctx);
      return;
    }

    const updated = await toggleAlert(alertId, user.id);
    const t = getLocale(user.language || 'ru');
    await safeAnswerCbQuery(ctx, updated ? t.alerts.toggledToast(updated.enabled) : '');
    return showAlertsList(ctx, user);
  });

  bot.action(/^alert:delete:([a-fA-F0-9]{24})$/, async (ctx) => {
    const alertId = ctx.match[1];
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      await safeAnswerCbQuery(ctx);
      return;
    }

    await deleteAlert(alertId, user.id);
    const t = getLocale(user.language || 'ru');
    await safeAnswerCbQuery(ctx, t.alerts.deletedToast);
    return showAlertsList(ctx, user);
  });
}
