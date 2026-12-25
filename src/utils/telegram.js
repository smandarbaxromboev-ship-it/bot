import fs from 'fs';
import { getImagePath, getStickerId } from '../../assets/stickers/stickerIds.js';

/**
 * Безопасное экранирование пользовательского ввода для HTML parse_mode.
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Форматирует число с пробелом в качестве разделителя тысяч и заданным округлением.
 */
export function formatNumber(value, decimals = 2) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';

  const fixed = num.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  if (decimals === 0) return formattedInt;
  // Убираем лишние нули только если decimals > 2
  return `${formattedInt}.${decPart}`;
}

/**
 * Умное форматирование курса: 2 знака для крупных чисел, 4 для < 10, 6 для < 0.01 (например UZS -> USD).
 */
export function formatSmartRate(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const abs = Math.abs(num);
  if (abs === 0) return '0.00';
  if (abs >= 10) return formatNumber(num, 2);
  if (abs >= 0.01) return formatNumber(num, 4);
  return formatNumber(num, 6);
}

/**
 * Форматирует дату YYYY-MM-DD или Date в DD.MM.YYYY.
 */
export function formatDate(dateInput) {
  if (!dateInput) return '—';
  if (typeof dateInput === 'string') {
    const isoMatch = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[3]}.${isoMatch[2]}.${isoMatch[1]}`;
    }
    const dotMatch = dateInput.match(/^(\d{2})\.(\d{2})\.(\d{4})/);
    if (dotMatch) return dateInput;
  }
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

/**
 * Форматирует время HH:MM:SS в локальном часовом поясе.
 */
export function formatTime(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: process.env.TZ || 'Asia/Tashkent',
  });
}

/**
 * Удаляет поле style из inline_keyboard, если версия Telegram API не поддерживает цветные кнопки.
 */
function stripButtonStyles(extra) {
  if (!extra?.reply_markup?.inline_keyboard) return extra;
  return {
    ...extra,
    reply_markup: {
      ...extra.reply_markup,
      inline_keyboard: extra.reply_markup.inline_keyboard.map((row) =>
        row.map((btn) => {
          const { style, ...rest } = btn;
          return rest;
        })
      ),
    },
  };
}

function isStyleUnsupportedError(err) {
  const desc = err?.response?.description || err?.message || '';
  return err?.response?.error_code === 400 && /style|inline_keyboard|button/i.test(desc);
}

/**
 * Проверяет, заблокировал ли пользователь бота или удалил чат.
 */
export function isUserBlockedError(err) {
  const code = err?.response?.error_code;
  const desc = err?.response?.description || err?.message || '';
  return (
    code === 403 ||
    /bot was blocked by the user|user is deactivated|chat not found/i.test(desc)
  );
}

/**
 * Безопасный answerCbQuery (игнорирует просроченные callback_query).
 */
export async function safeAnswerCbQuery(ctx, text = '', showAlert = false) {
  try {
    if (ctx.callbackQuery) {
      await ctx.answerCbQuery(text, { show_alert: showAlert });
    }
  } catch {
    // Игнорируем устаревшие или повторные callback_query
  }
}

/**
 * Отправляет HTML-сообщение с поддержкой цветных кнопок и автоматическим откатом на стандартные.
 */
export async function safeReplyHtml(ctx, html, extra = {}) {
  const options = { parse_mode: 'HTML', ...extra };
  try {
    return await ctx.reply(html, options);
  } catch (err) {
    if (isStyleUnsupportedError(err)) {
      return await ctx.reply(html, stripButtonStyles(options));
    }
    throw err;
  }
}

/**
 * Отправляет HTML-сообщение конкретному chatId (используется для фоновых уведомлений).
 */
export async function safeSendHtml(telegram, chatId, html, extra = {}) {
  const options = { parse_mode: 'HTML', ...extra };
  try {
    return await telegram.sendMessage(chatId, html, options);
  } catch (err) {
    if (isStyleUnsupportedError(err)) {
      return await telegram.sendMessage(chatId, html, stripButtonStyles(options));
    }
    throw err;
  }
}

/**
 * Редактирует текущее сообщение, если возможно, иначе отправляет новое.
 * Корректно обрабатывает повторное нажатие кнопки ("message is not modified")
 * и случаи, когда предыдущее сообщение было фотографией.
 */
export async function safeEditOrReplyHtml(ctx, html, extra = {}) {
  const options = { parse_mode: 'HTML', ...extra };

  const isCallback = Boolean(ctx.callbackQuery?.message);
  const isPhotoMessage = Boolean(ctx.callbackQuery?.message?.photo);

  if (isCallback && !isPhotoMessage) {
    try {
      return await ctx.editMessageText(html, options);
    } catch (err) {
      const desc = err?.response?.description || err?.message || '';
      if (/message is not modified/i.test(desc)) {
        return null;
      }
      if (isStyleUnsupportedError(err)) {
        try {
          return await ctx.editMessageText(html, stripButtonStyles(options));
        } catch (retryErr) {
          const retryDesc = retryErr?.response?.description || retryErr?.message || '';
          if (/message is not modified/i.test(retryDesc)) {
            return null;
          }
        }
      }
      // Если редактирование невозможно — отправляем новое сообщение
    }
  }

  return await safeReplyHtml(ctx, html, options);
}

/**
 * Безопасно отправляет стикер, если его file_id настроен.
 */
export async function sendConfiguredSticker(telegram, chatId, stickerKey) {
  const fileId = getStickerId(stickerKey);
  if (!fileId) return false;
  try {
    await telegram.sendSticker(chatId, fileId);
    return true;
  } catch (err) {
    if (isUserBlockedError(err)) throw err;
    console.warn(`[Media] Не удалось отправить стикер "${stickerKey}":`, err.message);
    return false;
  }
}

// Кэш Telegram file_id загруженных баннеров, чтобы не пересылать PNG-файл каждый раз
const uploadedPhotoCache = new Map();

/**
 * Безопасно отправляет локальное изображение с HTML-подписью и кнопками.
 * После первой отправки кэширует Telegram file_id для мгновенной доставки.
 */
export async function sendConfiguredPhotoOrHtml(telegram, chatId, imageKey, captionHtml, extra = {}) {
  const imgPath = getImagePath(imageKey);
  if (!imgPath) {
    return await safeSendHtml(telegram, chatId, captionHtml, extra);
  }

  const options = {
    caption: captionHtml,
    parse_mode: 'HTML',
    ...extra,
  };

  const cachedFileId = uploadedPhotoCache.get(imageKey);
  const photoPayload = cachedFileId || { source: fs.createReadStream(imgPath) };

  try {
    const sent = await telegram.sendPhoto(chatId, photoPayload, options);
    if (!cachedFileId && Array.isArray(sent?.photo) && sent.photo.length > 0) {
      uploadedPhotoCache.set(imageKey, sent.photo[sent.photo.length - 1].file_id);
    }
    return sent;
  } catch (err) {
    if (isUserBlockedError(err)) throw err;
    if (cachedFileId) {
      uploadedPhotoCache.delete(imageKey);
    }
    if (isStyleUnsupportedError(err)) {
      try {
        const sent = await telegram.sendPhoto(
          chatId,
          { source: fs.createReadStream(imgPath) },
          stripButtonStyles(options)
        );
        if (Array.isArray(sent?.photo) && sent.photo.length > 0) {
          uploadedPhotoCache.set(imageKey, sent.photo[sent.photo.length - 1].file_id);
        }
        return sent;
      } catch (retryErr) {
        if (isUserBlockedError(retryErr)) throw retryErr;
      }
    }
    console.warn(`[Media] Не удалось отправить изображение "${imageKey}", отправляю текстом:`, err.message);
    return await safeSendHtml(telegram, chatId, captionHtml, extra);
  }
}
