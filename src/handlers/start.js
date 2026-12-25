import { getLocale } from '../locales/index.js';
import {
  clearSessionState,
  countActiveAlerts,
  createUser,
  findUserByTelegramId,
} from '../services/userService.js';
import { getLatestRates, getPairRate, getPreviousPairRate } from '../services/currencyService.js';
import {
  allRatesKeyboard,
  languageKeyboard,
  mainMenuKeyboard,
  mainReplyKeyboard,
  profileKeyboard,
} from '../keyboards/menus.js';
import {
  escapeHtml,
  formatDate,
  formatNumber,
  formatSmartRate,
  formatTime,
  safeAnswerCbQuery,
  safeEditOrReplyHtml,
  safeReplyHtml,
  sendConfiguredPhotoOrHtml,
  sendConfiguredSticker,
} from '../utils/telegram.js';

/**
 * Показывает главное меню зарегистрированному пользователю.
 */
export async function showMainMenu(ctx, user, { sendReplyKeyboard = false } = {}) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  await clearSessionState(user.telegram_id);

  if (sendReplyKeyboard) {
    await ctx.reply(t.menu.replyMenuHint, mainReplyKeyboard(lang));
  }

  const titleHtml = t.menu.title(escapeHtml(user.name || 'Friend'));
  return safeEditOrReplyHtml(ctx, titleHtml, mainMenuKeyboard(lang));
}

/**
 * Показывает курсы выбранной базовой валюты (UZS, USD, EUR, RUB) ко всем остальным валютам.
 */
export async function showAllRates(ctx, user, { forceRefresh = false, baseCurrency = null } = {}) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  clearSessionState(user.telegram_id);

  const activeBase = baseCurrency || user.default_currency || 'USD';
  const data = await getLatestRates({ forceRefresh });
  if (!data || !data.rates) {
    sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'error');
    return safeEditOrReplyHtml(ctx, t.rates.noData, allRatesKeyboard(lang, activeBase));
  }

  const baseInfo = t.currencies[activeBase];
  const multiplier = activeBase === 'UZS' ? 10000 : 1;
  const amountLabel = activeBase === 'UZS' ? '10 000' : '1';
  const targetCodes = ['UZS', 'USD', 'EUR', 'RUB'].filter((c) => c !== activeBase);

  const lines = [
    `${t.rates.title} — ${baseInfo.flag} <b>${amountLabel} ${activeBase}</b>`,
    `<i>${t.rates.subtitle}</i>`,
    '━━━━━━━━━━━━━━━━━━',
    '',
  ];

  for (const target of targetCodes) {
    const targetInfo = t.currencies[target];
    const currentPair = getPairRate(activeBase, target, data.rates);
    const prevPair = getPreviousPairRate(activeBase, target, data.rates);
    if (currentPair === null) continue;

    const currentVal = currentPair * multiplier;
    const prevVal = prevPair !== null ? prevPair * multiplier : currentVal;
    const diff = currentVal - prevVal;
    const diffPct = prevVal > 0 ? (diff / prevVal) * 100 : 0;

    let indicator = '➖';
    let diffText = t.rates.unchanged;

    if (diff > 1e-6) {
      indicator = '📈 🟢';
      diffText = `+${formatSmartRate(diff)} ${target} (+${formatNumber(diffPct, 2)}%)`;
    } else if (diff < -1e-6) {
      indicator = '📉 🔴';
      diffText = `${formatSmartRate(diff)} ${target} (${formatNumber(diffPct, 2)}%)`;
    }

    lines.push(
      `${targetInfo.flag} <b>${amountLabel} ${activeBase} = ${formatSmartRate(currentVal)} ${target}</b>`
    );
    lines.push(`     ${indicator} <i>${diffText}</i>`);
    lines.push('');
  }

  lines.push('━━━━━━━━━━━━━━━━━━');
  lines.push(`${t.rates.dateLabel}: <b>${formatDate(data.rateDate)}</b>`);
  lines.push(`${t.rates.updatedLabel}: <b>${formatTime(data.fetchedAt)}</b>`);

  if (data.isStale) {
    lines.push('');
    lines.push(t.rates.staleWarning);
  }

  if (forceRefresh && ctx.callbackQuery) {
    safeAnswerCbQuery(ctx, data.isStale ? t.rates.cachedToast : t.rates.refreshedToast);
  }

  return safeEditOrReplyHtml(ctx, lines.join('\n'), allRatesKeyboard(lang, activeBase));
}

/**
 * Показывает карточку профиля пользователя.
 */
export async function showProfile(ctx, user) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  await clearSessionState(user.telegram_id);

  const alertsCount = await countActiveAlerts(user.id);
  const ccyInfo = t.currencies[user.default_currency] || t.currencies.USD;

  const html = t.profile.card({
    name: escapeHtml(user.name || '—'),
    languageLabel: t.langName,
    defaultCurrency: `${ccyInfo.flag} ${ccyInfo.code}`,
    notificationsEnabled: Boolean(user.notifications_enabled),
    alertsCount,
    createdAt: formatDate(user.created_at),
  });

  return safeEditOrReplyHtml(ctx, html, profileKeyboard(lang));
}

/**
 * Регистрирует обработчик /start, главного меню, профиля и курсов.
 */
export function registerStartHandlers(bot) {
  bot.start(async (ctx) => {
    const telegramId = ctx.from.id;
    let user = await findUserByTelegramId(telegramId);

    if (user && user.registration_step === 'completed') {
      await showMainMenu(ctx, user, { sendReplyKeyboard: true });
      return;
    }

    if (!user) {
      user = await createUser(telegramId, 'ru');
    }

    // Шаг 1: Приветственный стикер + изображение + приветствие + выбор языка
    const t = getLocale(user.language || 'ru');
    await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'welcome');
    await sendConfiguredPhotoOrHtml(
      ctx.telegram,
      ctx.chat.id,
      'welcome',
      t.registration.welcome,
      languageKeyboard('reg_lang', false)
    );
  });

  bot.action('menu:main', async (ctx) => {
    safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showMainMenu(ctx, user);
  });

  bot.action('menu:rates', async (ctx) => {
    safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showAllRates(ctx, user, { forceRefresh: false });
  });

  bot.action(/^rates:base:(UZS|USD|EUR|RUB)$/, async (ctx) => {
    safeAnswerCbQuery(ctx);
    const baseCurrency = ctx.match[1];
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showAllRates(ctx, user, { forceRefresh: false, baseCurrency });
  });

  bot.action(/^rates:refresh(?::(UZS|USD|EUR|RUB))?$/, async (ctx) => {
    const baseCurrency = ctx.match[1] || null;
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      safeAnswerCbQuery(ctx);
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showAllRates(ctx, user, { forceRefresh: true, baseCurrency });
  });

  bot.action('menu:profile', async (ctx) => {
    safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showProfile(ctx, user);
  });
}
