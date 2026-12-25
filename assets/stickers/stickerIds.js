import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IMAGES_DIR = path.resolve(__dirname, '..', 'images');

/**
 * Централизованная конфигурация стикеров Telegram.
 *
 * ВАЖНО:
 * Здесь нет выдуманных file_id — Telegram принимает только реальные file_id,
 * выданные для вашего конкретного бота.
 *
 * Как получить реальный file_id стикера:
 * 1. Запустите бота (npm run dev).
 * 2. Отправьте боту в личном чате любой понравившийся стикер.
 * 3. Бот автоматически ответит сообщением с его точным file_id.
 * 4. Вставьте полученный file_id в .env (например STICKER_WELCOME=CAACAgIAA...)
 *    или прямо в объект STICKER_IDS ниже.
 *
 * Если file_id не задан (пустая строка или null), бот просто пропустит
 * отправку стикера и продолжит работу без ошибок.
 */
export const STICKER_IDS = {
  welcome: process.env.STICKER_WELCOME?.trim() || null,
  success: process.env.STICKER_SUCCESS?.trim() || null,
  growth: process.env.STICKER_GROWTH?.trim() || null,
  decline: process.env.STICKER_DECLINE?.trim() || null,
  converter: process.env.STICKER_CONVERTER?.trim() || null,
  alert: process.env.STICKER_ALERT?.trim() || null,
  error: process.env.STICKER_ERROR?.trim() || null,
};

/**
 * Централизованная конфигурация изображений бота.
 * Если файл отсутствует на диске, бот корректно продолжает работу без изображения.
 */
export const IMAGE_PATHS = {
  welcome: path.join(IMAGES_DIR, 'welcome.png'),
  currencies: path.join(IMAGES_DIR, 'currencies.png'),
  success: path.join(IMAGES_DIR, 'success.png'),
  growth: path.join(IMAGES_DIR, 'growth.png'),
  decline: path.join(IMAGES_DIR, 'decline.png'),
};

/**
 * Возвращает file_id стикера, если он настроен.
 */
export function getStickerId(key) {
  const id = STICKER_IDS[key];
  return typeof id === 'string' && id.length > 0 ? id : null;
}

/**
 * Возвращает абсолютный путь к изображению, если файл существует и не пуст.
 */
export function getImagePath(key) {
  const imgPath = IMAGE_PATHS[key];
  if (!imgPath) return null;
  try {
    const stat = fs.statSync(imgPath);
    return stat.isFile() && stat.size > 0 ? imgPath : null;
  } catch {
    return null;
  }
}
