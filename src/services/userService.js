import { User } from '../models/User.js';
import { Alert } from '../models/Alert.js';

function normalizeDoc(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return { ...obj, id: String(obj._id) };
}

export async function findUserByTelegramId(telegramId) {
  const user = await User.findOne({ telegram_id: telegramId }).lean();
  return normalizeDoc(user);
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
  return normalizeDoc(user);
}

export async function updateUserLanguage(telegramId, language, nextStep = null) {
  const update = { language };
  if (nextStep) update.registration_step = nextStep;

  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    { $set: update },
    { new: true }
  ).lean();
  return normalizeDoc(user);
}

export async function updateUserName(telegramId, name, completeRegistration = false) {
  const update = { name, session_state: null };
  if (completeRegistration) {
    update.registration_step = 'completed';
  }

  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    { $set: update },
    { new: true }
  ).lean();
  return normalizeDoc(user);
}

export async function updateDefaultCurrency(telegramId, currency) {
  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    { $set: { default_currency: currency } },
    { new: true }
  ).lean();
  return normalizeDoc(user);
}

export async function setNotificationsEnabled(telegramId, enabled) {
  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    { $set: { notifications_enabled: Boolean(enabled) } },
    { new: true }
  ).lean();
  return normalizeDoc(user);
}

export async function setSessionState(telegramId, state) {
  const user = await User.findOneAndUpdate(
    { telegram_id: telegramId },
    { $set: { session_state: state || null } },
    { new: true }
  ).lean();
  return normalizeDoc(user);
}

export async function clearSessionState(telegramId) {
  return setSessionState(telegramId, null);
}

export async function getUserAlerts(userId) {
  const alerts = await Alert.find({ user_id: userId }).sort({ created_at: -1 }).lean();
  return alerts.map(normalizeDoc);
}

export async function countActiveAlerts(userId) {
  return Alert.countDocuments({ user_id: userId, enabled: true });
}

export async function createAlert({
  userId,
  currency,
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
  await User.updateOne({ _id: userId }, { $set: { notifications_enabled: false } });
}

export async function disableUserNotificationsByTelegramId(telegramId) {
  await User.updateOne({ telegram_id: telegramId }, { $set: { notifications_enabled: false } });
}
