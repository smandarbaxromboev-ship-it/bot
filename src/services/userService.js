import { User } from '../models/User.js';
import { Alert } from '../models/Alert.js';

// Быстрый кэш пользователей в RAM — убирает лишние сетевые запросы к MongoDB Atlas на каждом клике
const userCache = new Map();

function normalizeDoc(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return { ...obj, id: String(obj._id) };
}

function cacheUser(user) {
  if (user && user.telegram_id) {
    userCache.set(user.telegram_id, user);
  }
  return user;
}

export async function findUserByTelegramId(telegramId) {
  if (userCache.has(telegramId)) {
    return userCache.get(telegramId);
  }
  const user = await User.findOne({ telegram_id: telegramId }).lean();
  return cacheUser(normalizeDoc(user));
}

export async function createUser(telegramId, language = 'ru') {
  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    {
      $setOnInsert: {
        telegram_id: telegramId,
        language,
        registration_step: 'language',
      },
    },
    { new: true, upsert: true }
  ).lean();
  return cacheUser(normalizeDoc(user));
}

export async function updateUserLanguage(telegramId, language, nextStep = null) {
  const update = { language };
  if (nextStep) update.registration_step = nextStep;

  const cached = userCache.get(telegramId);
  if (cached) {
    Object.assign(cached, update);
  }

  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    { $set: update },
    { new: true }
  ).lean();
  return cacheUser(normalizeDoc(user));
}

export async function updateUserName(telegramId, name, completeRegistration = false) {
  const update = { name, session_state: null };
  if (completeRegistration) {
    update.registration_step = 'completed';
  }

  const cached = userCache.get(telegramId);
  if (cached) {
    Object.assign(cached, update);
  }

  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    { $set: update },
    { new: true }
  ).lean();
  return cacheUser(normalizeDoc(user));
}

export async function updateDefaultCurrency(telegramId, currency) {
  const cached = userCache.get(telegramId);
  if (cached) {
    cached.default_currency = currency;
  }

  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    { $set: { default_currency: currency } },
    { new: true }
  ).lean();
  return cacheUser(normalizeDoc(user));
}

export async function setNotificationsEnabled(telegramId, enabled) {
  const val = Boolean(enabled);
  const cached = userCache.get(telegramId);
  if (cached) {
    cached.notifications_enabled = val;
  }

  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    { $set: { notifications_enabled: val } },
    { new: true }
  ).lean();
  return cacheUser(normalizeDoc(user));
}

export async function setSessionState(telegramId, state) {
  const nextState = state || null;
  const cached = userCache.get(telegramId);
  if (cached) {
    cached.session_state = nextState;
  }

  // Сохраняем в MongoDB в фоне, не задерживая ответ пользователю
  User.updateOne({ telegram_id: telegramId }, { $set: { session_state: nextState } }).catch(
    (err) => console.error('[UserService] Ошибка сохранения session_state:', err.message)
  );
  return cached || null;
}

export async function clearSessionState(telegramId) {
  const cached = userCache.get(telegramId);
  if (cached && cached.session_state === null) {
    return cached;
  }
  return setSessionState(telegramId, null);
}

export async function getUserAlerts(userId) {
  const alerts = await Alert.find({ user_id: userId }).sort({ created_at: -1 }).lean();
  return alerts.map((a) => ({
    ...normalizeDoc(a),
    quote_currency: a.quote_currency || 'UZS',
  }));
}

export async function countActiveAlerts(userId) {
  return Alert.countDocuments({ user_id: userId, enabled: true });
}

export async function createAlert({
  userId,
  currency,
  quoteCurrency = 'UZS',
  alertType,
  targetRate = null,
  condition = null,
  frequency = 'on_change',
  lastProcessedRate = null,
  lastProcessedDate = null,
}) {
  const alert = await Alert.create({
    user_id: userId,
    currency,
    quote_currency: quoteCurrency,
    alert_type: alertType,
    target_rate: targetRate,
    condition,
    frequency,
    enabled: true,
    last_processed_rate: lastProcessedRate,
    last_processed_date: lastProcessedDate,
    target_crossed: false,
  });
  return normalizeDoc(alert);
}

export async function toggleAlert(alertId, userId) {
  const alert = await Alert.findOne({ _id: alertId, user_id: userId });
  if (!alert) return null;
  alert.enabled = !alert.enabled;
  await alert.save();
  return normalizeDoc(alert);
}

export async function deleteAlert(alertId, userId) {
  const res = await Alert.deleteOne({ _id: alertId, user_id: userId });
  return res.deletedCount > 0;
}

export async function disableAllAlertsForUser(userId) {
  await Alert.updateMany({ user_id: userId }, { $set: { enabled: false } });
  const updated = await User.findOneAndUpdate(
    { _id: userId },
    { $set: { notifications_enabled: false } },
    { new: true }
  ).lean();
  if (updated) cacheUser(normalizeDoc(updated));
}

export async function disableUserNotificationsByTelegramId(telegramId) {
  const cached = userCache.get(telegramId);
  if (cached) cached.notifications_enabled = false;
  await User.updateOne({ telegram_id: telegramId }, { $set: { notifications_enabled: false } });
}
