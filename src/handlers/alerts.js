import {
  getCurrencyFullLabel,
  getLocale,
  SUPPORTED_CURRENCIES,
} from '../locales/index.js';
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
import { getLatestRates, getPairRate } from '../services/currencyService.js';
import {
  alertConditionKeyboard,
  alertFrequencyKeyboard,
  alertsListKeyboard,
  alertsMainKeyboard,
  alertTypeKeyboard,
  allCurrenciesKeyboard,
  cancelInputKeyboard,
  quoteCurrencyKeyboard,
} from '../keyboards/menus.js';
import { parsePositiveAmount } from './converter.js';
import {
  formatSmartRate,
  safeAnswerCbQuery,
  safeEditOrReplyHtml,
  safeReplyHtml,
  sendConfiguredSticker,
} from '../utils/telegram.js';

function getPairLabel(lang, baseCode, quoteCode = 'UZS') {
  const t = getLocale(lang);
  const base = t.currencies[baseCode];
  const quote = t.currencies[quoteCode];
  return `${base.flag} ${base.code} → ${quote.flag} ${quote.code}`;
}

/**
 * Формирует читаемое описание правила уведомления.
 */
function buildAlertSummary(
  lang,
  { currency, quoteCurrency = 'UZS', alertType, targetRate, condition, frequency }
) {
  const t = getLocale(lang);
  const pairLabel = getPairLabel(lang, currency, quoteCurrency);
  const typeLabel = t.alerts.types[alertType] || alertType;
  const lines = [`💱 ${pairLabel}`, `🔔 ${typeLabel}`];

  if (alertType === 'target' && targetRate && condition) {
    const condLabel = t.alerts.conditions[condition] || condition;
    lines.push(`🎯 ${condLabel}: <b>${formatSmartRate(targetRate)} ${quoteCurrency}</b>`);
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
  clearSessionState(user.telegram_id);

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
  clearSessionState(user.telegram_id);

  const alerts = await getUserAlerts(user.id);
  if (alerts.length === 0) {
    return safeEditOrReplyHtml(ctx, t.alerts.listEmpty, alertsListKeyboard(lang, []));
  }

  const lines = [t.alerts.listHeader];
  alerts.forEach((a, idx) => {
    const quoteCode = a.quote_currency || 'UZS';
    const pairLabel = getPairLabel(lang, a.currency, quoteCode);
    const status = a.enabled ? '🟢' : '⏸';
    const typeText = t.alerts.types[a.alert_type] || a.alert_type;
    const freqText = t.alerts.frequencies[a.frequency] || a.frequency;

    let detail = `${idx + 1}. ${status} <b>${pairLabel}</b> — ${typeText}`;
    if (a.alert_type === 'target') {
      const condText = t.alerts.conditions[a.condition] || '';
      detail += ` (${condText} <b>${formatSmartRate(a.target_rate)} ${quoteCode}</b>)`;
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

  const quoteCurrency = state.quoteCurrency || 'UZS';
  const targetRate = parsePositiveAmount(text);
  if (targetRate === null) {
    sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'error');
    await safeReplyHtml(
      ctx,
      t.alerts.invalidTarget,
      cancelInputKeyboard(lang, `alert:type:${state.currency}:${quoteCurrency}:target`)
    );
    return true;
  }

  const nextState = {
    action: 'alert_draft',
    currency: state.currency,
    quoteCurrency,
    alertType: 'target',
    condition: state.condition,
    targetRate,
  };
  setSessionState(user.telegram_id, nextState);

  const summary = buildAlertSummary(lang, nextState);
  await safeReplyHtml(
    ctx,
    t.alerts.chooseFrequency(summary),
    alertFrequencyKeyboard(lang, `alert:cond:${state.currency}:${quoteCurrency}:${state.condition}`)
  );
  return true;
}

/**
 * Регистрирует все обработчики уведомлений.
 */
export function registerAlertsHandlers(bot) {
  bot.action('menu:alerts', async (ctx) => {
    safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showAlertsMenu(ctx, user);
  });

  bot.action('alert:enable', async (ctx) => {
    safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    await setNotificationsEnabled(user.telegram_id, true);
    const lang = user.language || 'ru';
    const t = getLocale(lang);

    sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'alert');
    return safeEditOrReplyHtml(
      ctx,
      t.alerts.enabledSuccess,
      allCurrenciesKeyboard(lang, 'alert:base', 'menu:alerts')
    );
  });

  bot.action('alert:disable', async (ctx) => {
    safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    await disableAllAlertsForUser(user.id);
    clearSessionState(user.telegram_id);

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    return safeEditOrReplyHtml(ctx, t.alerts.disabledSuccess, alertsMainKeyboard(lang));
  });

  bot.action('alert:add', async (ctx) => {
    safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    clearSessionState(user.telegram_id);
    return safeEditOrReplyHtml(
      ctx,
      t.alerts.chooseCurrency,
      allCurrenciesKeyboard(lang, 'alert:base', 'menu:alerts')
    );
  });

  bot.action('alert:list', async (ctx) => {
    safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;
    return showAlertsList(ctx, user);
  });

  // Шаг 1 -> Шаг 2: выбрана базовая валюта (UZS, RUB, EUR, USD), теперь выбираем вторую валюту пары
  bot.action(/^alert:base:(UZS|RUB|EUR|USD)$/, async (ctx) => {
    safeAnswerCbQuery(ctx);
    const baseCurrency = ctx.match[1];
    if (!SUPPORTED_CURRENCIES.includes(baseCurrency)) return;

    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    clearSessionState(user.telegram_id);

    const baseLabel = getCurrencyFullLabel(lang, baseCurrency);
    return safeEditOrReplyHtml(
      ctx,
      t.alerts.chooseQuoteCurrency(baseLabel),
      quoteCurrencyKeyboard(lang, baseCurrency)
    );
  });

  // Шаг 2 -> Шаг 3: выбрана пара (например USD -> EUR), теперь выбираем тип алерта
  bot.action(/^alert:pair:(UZS|RUB|EUR|USD):(UZS|RUB|EUR|USD)$/, async (ctx) => {
    safeAnswerCbQuery(ctx);
    const [, baseCurrency, quoteCurrency] = ctx.match;
    if (baseCurrency === quoteCurrency) return;

    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    clearSessionState(user.telegram_id);

    const pairLabel = getPairLabel(lang, baseCurrency, quoteCurrency);
    return safeEditOrReplyHtml(
      ctx,
      t.alerts.chooseType(pairLabel),
      alertTypeKeyboard(lang, baseCurrency, quoteCurrency)
    );
  });

  bot.action(
    /^alert:type:(UZS|RUB|EUR|USD):(UZS|RUB|EUR|USD):(increase|decrease|any|target)$/,
    async (ctx) => {
      safeAnswerCbQuery(ctx);
      const [, baseCurrency, quoteCurrency, alertType] = ctx.match;
      const user = await findUserByTelegramId(ctx.from.id);
      if (!user || user.registration_step !== 'completed') return;

      const lang = user.language || 'ru';
      const t = getLocale(lang);
      const pairLabel = getPairLabel(lang, baseCurrency, quoteCurrency);

      if (alertType === 'target') {
        return safeEditOrReplyHtml(
          ctx,
          t.alerts.chooseCondition(pairLabel),
          alertConditionKeyboard(lang, baseCurrency, quoteCurrency)
        );
      }

      const draft = {
        action: 'alert_draft',
        currency: baseCurrency,
        quoteCurrency,
        alertType,
      };
      setSessionState(user.telegram_id, draft);

      const summary = buildAlertSummary(lang, draft);
      return safeEditOrReplyHtml(
        ctx,
        t.alerts.chooseFrequency(summary),
        alertFrequencyKeyboard(lang, `alert:pair:${baseCurrency}:${quoteCurrency}`)
      );
    }
  );

  bot.action(/^alert:cond:(UZS|RUB|EUR|USD):(UZS|RUB|EUR|USD):(gte|lte)$/, async (ctx) => {
    safeAnswerCbQuery(ctx);
    const [, baseCurrency, quoteCurrency, condition] = ctx.match;
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);

    setSessionState(user.telegram_id, {
      action: 'alert_target_rate',
      currency: baseCurrency,
      quoteCurrency,
      condition,
    });

    const ratesData = await getLatestRates({ forceRefresh: false });
    const pairRate = ratesData?.rates
      ? getPairRate(baseCurrency, quoteCurrency, ratesData.rates)
      : null;
    const currentRate = pairRate !== null ? formatSmartRate(pairRate) : null;

    const pairLabel = getPairLabel(lang, baseCurrency, quoteCurrency);
    const condText = t.alerts.conditions[condition];

    return safeEditOrReplyHtml(
      ctx,
      t.alerts.enterTarget(pairLabel, currentRate, condText, quoteCurrency),
      cancelInputKeyboard(lang, `alert:type:${baseCurrency}:${quoteCurrency}:target`)
    );
  });

  bot.action(/^alert:freq:(on_change|daily|threshold_only)$/, async (ctx) => {
    safeAnswerCbQuery(ctx);
    const frequency = ctx.match[1];
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    const draft = user.session_state;

    if (!draft || draft.action !== 'alert_draft') {
      return showAlertsMenu(ctx, user);
    }

    const quoteCurrency = draft.quoteCurrency || 'UZS';
    const ratesData = await getLatestRates({ forceRefresh: false });
    const currentPairRate = ratesData?.rates
      ? getPairRate(draft.currency, quoteCurrency, ratesData.rates)
      : null;

    await setNotificationsEnabled(user.telegram_id, true);
    await createAlert({
      userId: user.id,
      currency: draft.currency,
      quoteCurrency,
      alertType: draft.alertType,
      targetRate: draft.targetRate || null,
      condition: draft.condition || null,
      frequency,
      lastProcessedRate: currentPairRate,
      lastProcessedDate: ratesData?.rateDate || null,
    });
    clearSessionState(user.telegram_id);

    const summary = buildAlertSummary(lang, { ...draft, quoteCurrency, frequency });
    sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'alert');
    return safeEditOrReplyHtml(ctx, t.alerts.saved(summary), alertsMainKeyboard(lang));
  });

  bot.action(/^alert:toggle:([a-fA-F0-9]{24})$/, async (ctx) => {
    const alertId = ctx.match[1];
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      safeAnswerCbQuery(ctx);
      return;
    }

    const updated = await toggleAlert(alertId, user.id);
    const t = getLocale(user.language || 'ru');
    safeAnswerCbQuery(ctx, updated ? t.alerts.toggledToast(updated.enabled) : '');
    return showAlertsList(ctx, user);
  });

  bot.action(/^alert:delete:([a-fA-F0-9]{24})$/, async (ctx) => {
    const alertId = ctx.match[1];
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      safeAnswerCbQuery(ctx);
      return;
    }

    await deleteAlert(alertId, user.id);
    const t = getLocale(user.language || 'ru');
    safeAnswerCbQuery(ctx, t.alerts.deletedToast);
    return showAlertsList(ctx, user);
  });
}
