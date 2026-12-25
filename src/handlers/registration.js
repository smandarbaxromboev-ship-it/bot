import { getLocale, SUPPORTED_LANGUAGES } from '../locales/index.js';
import {
  findUserByTelegramId,
  updateUserLanguage,
  updateUserName,
} from '../services/userService.js';
import { mainMenuKeyboard, mainReplyKeyboard } from '../keyboards/menus.js';
import {
  escapeHtml,
  safeAnswerCbQuery,
  safeEditOrReplyHtml,
  safeReplyHtml,
  sendConfiguredPhotoOrHtml,
  sendConfiguredSticker,
} from '../utils/telegram.js';

/**
 * Валидирует имя пользователя (2–50 символов).
 */
export function validateUserName(rawText) {
  const cleaned = String(rawText || '').trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2 || cleaned.length > 50) {
    return null;
  }
  return cleaned;
}

/**
 * Обрабатывает ввод имени во время пошаговой регистрации.
 */
export async function handleRegistrationNameInput(ctx, user, text) {
  const lang = user.language || 'ru';
  const t = getLocale(lang);
  const validName = validateUserName(text);

  if (!validName) {
    await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'error');
    await safeReplyHtml(ctx, t.registration.invalidName);
    return true;
  }

  const updatedUser = await updateUserName(user.telegram_id, validName, true);
  const safeName = escapeHtml(updatedUser.name);

  // Стикер и изображение успешной регистрации
  await sendConfiguredSticker(ctx.telegram, ctx.chat.id, 'success');
  await sendConfiguredPhotoOrHtml(
    ctx.telegram,
    ctx.chat.id,
    'success',
    t.registration.success(safeName)
  );

  // Активируем Reply-клавиатуру и открываем Главное меню
  await ctx.reply(t.menu.replyMenuHint, mainReplyKeyboard(lang));
  await safeReplyHtml(ctx, t.menu.title(safeName), mainMenuKeyboard(lang));
  return true;
}

/**
 * Регистрирует callback-обработчики пошаговой регистрации.
 */
export function registerRegistrationHandlers(bot) {
  bot.action(/^reg_lang:(ru|uz|en)$/, async (ctx) => {
    await safeAnswerCbQuery(ctx);
    const chosenLang = ctx.match[1];
    if (!SUPPORTED_LANGUAGES.includes(chosenLang)) return;

    const telegramId = ctx.from.id;
    const existing = await findUserByTelegramId(telegramId);

    if (existing && existing.registration_step === 'completed') {
      const updated = await updateUserLanguage(telegramId, chosenLang);
      const t = getLocale(chosenLang);
      return safeEditOrReplyHtml(
        ctx,
        t.menu.title(escapeHtml(updated.name || 'Friend')),
        mainMenuKeyboard(chosenLang)
      );
    }

    await updateUserLanguage(telegramId, chosenLang, 'name');
    const t = getLocale(chosenLang);
    return safeEditOrReplyHtml(ctx, t.registration.askName);
  });
}
