import { getCurrencyFullLabel, getLocale, SUPPORTED_CURRENCIES } from '../locales/index.js';
import {
  clearSessionState,
  findUserByTelegramId,
  setSessionState,
} from '../services/userService.js';
import { convertAmount, getLatestRates } from '../services/currencyService.js';
import {
  cancelInputKeyboard,
  converterCurrencyKeyboard,
  converterResultKeyboard,
} from '../keyboards/menus.js';
import {
  formatDate,
  formatNumber,
  formatTime,
  safeAnswerCbQuery,
  safeEditOrReplyHtml,
  safeReplyHtml,
  sendConfiguredPhotoOrHtml,
  sendConfiguredSticker,
} from '../utils/telegram.js';

/**
 * Парсит и валидирует введённую пользователем сумму.
 * Допускает пробелы-разделители и запятую/точку как десятичный разделитель.
 */
export function parsePositiveAmount(rawText) {
  if (typeof rawText !== 'string') return null;
  const normalized = rawText.trim().replace(/\s+/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,6})?$/.test(normalized)) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0 || num > 1e15) return null;
  return num;
}

/**
 * Открывает экран выбора исходной валюты для конвертации.
 */
export async function showConverterMenu(ctx, user) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  await clearSessionState(user.telegram_id);
  return safeEditOrReplyHtml(ctx, t.converter.chooseCurrency, converterCurrencyKeyboard(lang));
}

/**
 * Обрабатывает ввод суммы для конвертера валют.
 */
export async function handleConverterAmountInput(ctx, user, text) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  const sourceCurrency = user.session_state?.currency;

  if (!SUPPORTED_CURRENCIES.includes(sourceCurrency)) {
    await clearSessionState(user.telegram_id);
    return false;
  }

  const amount = parsePositiveAmount(text);
  if (amount === null) {
    await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'error');
    await safeReplyHtml(ctx, t.converter.invalidAmount, cancelInputKeyboard(lang, 'menu:converter'));
    return true;
  }

  const ratesData = await getLatestRates({ forceRefresh: false });
  if (!ratesData || !ratesData.rates) {
    await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'error');
    await safeReplyHtml(ctx, t.rates.noData, converterCurrencyKeyboard(lang));
    return true;
  }

  const conversions = convertAmount(amount, sourceCurrency, ratesData.rates);
  const sourceInfo = t.currencies[sourceCurrency];
  const sourceDecimals = Number.isInteger(amount) ? 0 : 2;

  const lines = conversions.map((item) => {
    const info = t.currencies[item.currency];
    const decimals = item.currency === 'UZS' ? 2 : 2;
    return `${info.flag} <b>${info.code}</b> — <b>${formatNumber(item.amount, decimals)} ${info.code}</b>`;
  });

  const html = t.converter.result({
    sourceFlag: sourceInfo.flag,
    sourceCode: sourceInfo.code,
    formattedAmount: formatNumber(amount, sourceDecimals),
    lines,
    rateDate: formatDate(ratesData.rateDate),
    fetchedTime: formatTime(ratesData.fetchedAt),
    isStale: Boolean(ratesData.isStale),
  });

  await clearSessionState(user.telegram_id);

  // Тематический стикер/фото для результата конвертации
  await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'converter');
  await sendConfiguredPhotoOrHtml(
    ctx.telegram,
    ctx.chat.id,
    'currencies',
    html,
    converterResultKeyboard(lang, sourceCurrency)
  );
  return true;
}

/**
 * Регистрирует обработчики конвертера валют.
 */
export function registerConverterHandlers(bot) {
  bot.action('menu:converter', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showConverterMenu(ctx, user);
  });

  bot.action(/^conv:ccy:(UZS|RUB|EUR|USD)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const currency = ctx.match[1];
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    await setSessionState(user.telegram_id, { action: 'converter_amount', currency });

    const currencyLabel = getCurrencyFullLabel(lang, currency);
    return safeEditOrReplyHtml(
      ctx,
      t.converter.enterAmount(currencyLabel),
      cancelInputKeyboard(lang, 'menu:converter')
    );
  });
}
