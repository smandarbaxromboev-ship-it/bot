import { getCurrencyFullLabel, getLocale, TRACKED_CURRENCIES } from '../locales/index.js';
import { clearSessionState, findUserByTelegramId } from '../services/userService.js';
import { generateHistoryChart, getHistoricalRates } from '../services/currencyService.js';
import {
  historyAfterReportKeyboard,
  historyPeriodKeyboard,
  trackedCurrencyKeyboard,
} from '../keyboards/menus.js';
import {
  formatDate,
  formatNumber,
  safeAnswerCbQuery,
  safeEditOrReplyHtml,
  safeReplyHtml,
} from '../utils/telegram.js';

/**
 * Показывает экран выбора валюты для просмотра истории курсов.
 */
export async function showHistoryMenu(ctx, user) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  await clearSessionState(user.telegram_id);

  return safeEditOrReplyHtml(
    ctx,
    t.history.chooseCurrency,
    trackedCurrencyKeyboard(lang, 'hist:ccy', 'menu:main')
  );
}

/**
 * Регистрирует обработчики раздела «История курсов».
 */
export function registerHistoryHandlers(bot) {
  bot.action('menu:history', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showHistoryMenu(ctx, user);
  });

  bot.action(/^hist:ccy:(USD|EUR|RUB)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const currency = ctx.match[1];
    if (!TRACKED_CURRENCIES.includes(currency)) return;

    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    const ccyLabel = getCurrencyFullLabel(lang, currency);

    return safeEditOrReplyHtml(
      ctx,
      t.history.choosePeriod(ccyLabel),
      historyPeriodKeyboard(lang, currency)
    );
  });

  bot.action(/^hist:period:(USD|EUR|RUB):(7|30|90)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const currency = ctx.match[1];
    const days = Number(ctx.match[2]);

    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    const ccyLabel = getCurrencyFullLabel(lang, currency);

    await safeEditOrReplyHtml(ctx, t.history.loading);

    const rows = await getHistoricalRates(currency, days);
    if (!rows || rows.length < 2) {
      return safeEditOrReplyHtml(
        ctx,
        t.history.notEnoughData(ccyLabel, days),
        historyPeriodKeyboard(lang, currency)
      );
    }

    let maxRow = rows[0];
    let minRow = rows[0];
    for (const r of rows) {
      if (r.rate > maxRow.rate) maxRow = r;
      if (r.rate < minRow.rate) minRow = r;
    }

    // Показываем до 10 последних точек в подписи, чтобы гарантированно уложиться в лимит Telegram
    const displayRows = rows.slice(-10).reverse();
    const rowsText = displayRows
      .map((r) => {
        const diff = Number(r.diff || 0);
        const icon = diff > 0 ? '📈' : diff < 0 ? '📉' : '➖';
        const sign = diff > 0 ? '+' : '';
        return `📅 ${formatDate(r.rateDate)} — <b>${formatNumber(r.rate, 2)}</b> (${icon} ${sign}${formatNumber(diff, 2)})`;
      })
      .join('\n');

    const reportHtml = t.history.report({
      currencyLabel: ccyLabel,
      days,
      maxRate: formatNumber(maxRow.rate, 2),
      maxDate: formatDate(maxRow.rateDate),
      minRate: formatNumber(minRow.rate, 2),
      minDate: formatDate(minRow.rateDate),
      rowsText,
      totalCount: rows.length,
    });

    const chartBuffer = await generateHistoryChart(currency, days, rows);
    const keyboard = historyAfterReportKeyboard(lang, currency);

    if (chartBuffer) {
      try {
        await ctx.replyWithPhoto(
          { source: chartBuffer, filename: `${currency}_${days}d.png` },
          {
            caption: reportHtml,
            parse_mode: 'HTML',
            ...keyboard,
          }
        );
        return;
      } catch (err) {
        console.warn('[History] Не удалось отправить график как фото:', err.message);
      }
    }

    return safeEditOrReplyHtml(ctx, reportHtml, keyboard);
  });
}
