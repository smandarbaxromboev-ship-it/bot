import {
  getCurrencyFullLabel,
  getLocale,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LANGUAGES,
} from '../locales/index.js';
import {
  clearSessionState,
  findUserByTelegramId,
  setSessionState,
  updateDefaultCurrency,
  updateUserLanguage,
  updateUserName,
} from '../services/userService.js';
import {
  cancelInputKeyboard,
  defaultCurrencyKeyboard,
  languageKeyboard,
  mainMenuKeyboard,
  mainReplyKeyboard,
  settingsKeyboard,
} from '../keyboards/menus.js';
import { validateUserName } from './registration.js';
import {
  escapeHtml,
  safeAnswerCbQuery,
  safeEditOrReplyHtml,
  safeReplyHtml,
  sendConfiguredSticker,
} from '../utils/telegram.js';

/**
 * Показывает меню настроек профиля.
 */
export async function showSettingsMenu(ctx, user) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  await clearSessionState(user.telegram_id);

  return safeEditOrReplyHtml(ctx, t.settings.title, settingsKeyboard(lang));
}

/**
 * Обрабатывает ввод нового имени пользователя из настроек.
 */
export async function handleSettingsNameInput(ctx, user, text) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  const validName = validateUserName(text);

  if (!validName) {
    await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'error');
    await safeReplyHtml(
      ctx,
      t.registration.invalidName,
      cancelInputKeyboard(lang, 'menu:settings')
    );
    return true;
  }

  const updated = await updateUserName(user.telegram_id, validName, false);
  await safeReplyHtml(
    ctx,
    t.settings.nameUpdated(escapeHtml(updated.name)),
    settingsKeyboard(lang)
  );
  return true;
}

/**
 * Регистрирует обработчики раздела «Настройки» и смены языка.
 */
export function registerSettingsHandlers(bot) {
  bot.action('menu:settings', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    return showSettingsMenu(ctx, user);
  });

  bot.action('menu:language', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') {
      return safeReplyHtml(ctx, getLocale('ru').errors.notRegistered);
    }
    const lang = user.language || 'ru';
    const t = getLocale(lang);
    return safeEditOrReplyHtml(
      ctx,
      t.settings.chooseLanguage,
      languageKeyboard('set_lang', true, 'menu:main', lang)
    );
  });

  bot.action('settings:language', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    return safeEditOrReplyHtml(
      ctx,
      t.settings.chooseLanguage,
      languageKeyboard('set_lang', true, 'menu:settings', lang)
    );
  });

  bot.action(/^set_lang:(ru|uz|en)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const newLang = ctx.match[1];
    if (!SUPPORTED_LANGUAGES.includes(newLang)) return;

    const user = await findUserByTelegramId(ctx.from.id);
    if (!user) return;

    const updated = await updateUserLanguage(user.telegram_id, newLang);
    const t = getLocale(newLang);

    // Обновляем Reply-клавиатуру на выбранном языке
    await ctx.reply(t.settings.languageUpdated, mainReplyKeyboard(newLang));
    return safeReplyHtml(
      ctx,
      t.menu.title(escapeHtml(updated.name || 'Friend')),
      mainMenuKeyboard(newLang)
    );
  });

  bot.action('settings:name', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    await setSessionState(user.telegram_id, { action: 'settings_name' });

    return safeEditOrReplyHtml(
      ctx,
      t.settings.askNewName,
      cancelInputKeyboard(lang, 'menu:settings')
    );
  });

  bot.action('settings:default_ccy', async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    const lang = user.language || 'ru';
    const t = getLocale(lang);
    return safeEditOrReplyHtml(
      ctx,
      t.settings.chooseDefaultCurrency,
      defaultCurrencyKeyboard(lang)
    );
  });

  bot.action(/^settings:set_ccy:(UZS|RUB|EUR|USD)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const currency = ctx.match[1];
    if (!SUPPORTED_CURRENCIES.includes(currency)) return;

    const user = await findUserByTelegramId(ctx.from.id);
    if (!user || user.registration_step !== 'completed') return;

    await updateDefaultCurrency(user.telegram_id, currency);
    const lang = user.language || 'ru';
    const t = getLocale(lang);
    const label = getCurrencyFullLabel(lang, currency);

    return safeEditOrReplyHtml(
      ctx,
      t.settings.defaultCurrencyUpdated(label),
      settingsKeyboard(lang)
    );
  });
}
