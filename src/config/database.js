import dns from 'dns';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Подключается к MongoDB через Mongoose.
 * На Windows локальный роутер часто отклоняет SRV-запросы (querySrv ECONNREFUSED),
 * поэтому при такой ошибке автоматически переключаемся на публичные DNS (8.8.8.8 / 1.1.1.1).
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

  const options = {
    serverSelectionTimeoutMS: 8000,
    family: 4,
  };

  try {
    await mongoose.connect(uri, options);
  } catch (err) {
    if (/querySrv|ECONNREFUSED|ESERVFAIL|ETIMEOUT/i.test(err.message) && uri.startsWith('mongodb+srv://')) {
      console.warn('[MongoDB] Локальный DNS отклонил SRV-запрос, переключаюсь на 8.8.8.8 / 1.1.1.1...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(uri, options);
    } else {
      throw err;
    }
  }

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
