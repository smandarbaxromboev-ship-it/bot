import { getLocale } from '../locales/index.js';
import {
  clearSessionState,
  countActiveAlerts,
  createUser,
  findUserByTelegramId,
} from '../services/userService.js';
import { getLatestRates } from '../services/currencyService.js';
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
 * Показывает все актуальные официальные курсы валют.
 */
export async function showAllRates(ctx, user, { forceRefresh = false } = {}) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  await clearSessionState(user.telegram_id);

  const data = await getLatestRates({ forceRefresh });
  if (!data || !data.rates) {
    await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'error');
    return safeEditOrReplyHtml(ctx, t.rates.noData, allRatesKeyboard(lang));
  }

  const lines = [
    t.rates.title,
    `<i>${t.rates.subtitle}</i>`,
    '━━━━━━━━━━━━━━━━━━',
    '',
  ];

  for (const code of ['USD', 'EUR', 'RUB']) {
    const item = data.rates[code];
    if (!item) continue;
    const ccy = t.currencies[code];
    const diff = Number(item.diff || 0);
    const diffPct = Number(item.diffPercent || 0);

    let indicator = '➖';
    let diffText = t.rates.unchanged;

    if (diff > 0) {
      indicator = '📈 🟢';
      diffText = `+${formatNumber(diff, 2)} UZS (+${formatNumber(diffPct, 2)}%)`;
    } else if (diff < 0) {
      indicator = '📉 🔴';
      diffText = `${formatNumber(diff, 2)} UZS (${formatNumber(diffPct, 2)}%)`;
    }

    lines.push(`${ccy.flag} <b>1 ${code} = ${formatNumber(item.rate, 2)} UZS</b>`);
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
    await safeAnswerCbQuery(ctx, data.isStale ? t.rates.cachedToast : t.rates.refreshedToast);
  }

  return safeEditOrReplyHtml(ctx, lines.join('\n'), allRatesKeyboard(lang));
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
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showMainMenu(ctx, user);
  });

  bot.action('menu:rates', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showAllRates(ctx, user, { forceRefresh: false });
  });

  bot.action('rates:refresh', async (ctx) => {
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      await safeAnswerCbQuery(ctx);
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showAllRates(ctx, user, { forceRefresh: true });
  });

  bot.action('menu:profile', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showProfile(ctx, user);
  });
}
