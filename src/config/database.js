import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Подключается к MongoDB через Mongoose.
 */
export async function connectDatabase() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI не задан в файле .env');
  }

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Ошибка соединения:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Соединение разорвано.');
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });

  return mongoose.connection;
}

/**
 * Проверяет состояние подключения к MongoDB (для /health).
 */
export async function checkDatabaseConnection() {
  try {
    if (mongoose.connection.readyState !== 1) {
      return { ok: false, state: mongoose.connection.readyState, error: 'MongoDB not connected' };
    }
    await mongoose.connection.db.admin().ping();
    return { ok: true, db: mongoose.connection.name };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function closeDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
