import axios from 'axios';
import { ExchangeRate } from '../models/ExchangeRate.js';
import { TRACKED_CURRENCIES } from '../locales/index.js';
import { formatDate } from '../utils/telegram.js';

const CBU_LATEST_URL = 'https://cbu.uz/uz/arkhiv-kursov-valyut/json/';
const CBU_ARCHIVE_URL = 'https://cbu.uz/uz/arkhiv-kursov-valyut/json';
const QUICKCHART_URL = 'https://quickchart.io/chart';

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 минут кэш в RAM для мгновенных ответов
let memoryCache = null;
let memoryCacheAt = 0;

/**
 * Конвертирует дату формата DD.MM.YYYY (из API ЦБ РУз) в ISO YYYY-MM-DD.
 */
function parseCbuDateToIso(dateStr) {
  if (!dateStr) return new Date().toISOString().slice(0, 10);
  const match = String(dateStr).match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!match) return new Date().toISOString().slice(0, 10);
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/**
 * Преобразует объект Date в YYYY-MM-DD.
 */
function toIsoDate(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Сохраняет или обновляет курс валюты в MongoDB.
 */
async function saveRateToDb(currency, rate, rateDate) {
  await ExchangeRate.updateOne(
    { currency, rate_date: rateDate },
    { $set: { rate, fetched_at: new Date() } },
    { upsert: true }
  );
}

/**
 * Читает последние два опубликованных курса по каждой валюте из MongoDB.
 */
async function getRatesFromDb() {
  const rates = {};
  let latestDate = null;
  let latestFetchedAt = null;

  for (const ccy of TRACKED_CURRENCIES) {
    const entries = await ExchangeRate.find({ currency: ccy })
      .sort({ rate_date: -1 })
      .limit(2)
      .lean();

    if (!entries || entries.length === 0) continue;

    const current = entries[0];
    const prev = entries[1] || null;
    const currentRate = Number(current.rate);
    const previousRate = prev ? Number(prev.rate) : null;
    const diff = previousRate !== null ? Number((currentRate - previousRate).toFixed(4)) : 0;
    const diffPercent =
      previousRate && previousRate > 0 ? Number(((diff / previousRate) * 100).toFixed(3)) : 0;

    rates[ccy] = {
      currency: ccy,
      rate: currentRate,
      previousRate,
      diff,
      diffPercent,
      rateDate: current.rate_date,
      fetchedAt: current.fetched_at,
    };

    if (!latestDate || current.rate_date > latestDate) latestDate = current.rate_date;
    if (!latestFetchedAt || new Date(current.fetched_at) > new Date(latestFetchedAt)) {
      latestFetchedAt = current.fetched_at;
    }
  }

  if (Object.keys(rates).length === 0) return null;

  return {
    rates,
    rateDate: latestDate,
    fetchedAt: latestFetchedAt,
    isStale: true,
  };
}

/**
 * Централизованно запрашивает актуальные курсы у ЦБ Узбекистана и сохраняет в MongoDB.
 */
export async function fetchAndStoreLatestRates() {
  const response = await axios.get(CBU_LATEST_URL, {
    timeout: 12000,
    headers: { Accept: 'application/json' },
  });

  if (!Array.isArray(response.data)) {
    throw new Error('Некорректный формат ответа от API ЦБ Узбекистана');
  }

  const now = new Date();
  const parsed = {};
  let latestDate = null;

  for (const item of response.data) {
    if (!TRACKED_CURRENCIES.includes(item.Ccy)) continue;

    const nominal = Number(item.Nominal) || 1;
    const rate = Number((Number(item.Rate) / nominal).toFixed(4));
    const apiDiff = Number((Number(item.Diff || 0) / nominal).toFixed(4));
    const rateDate = parseCbuDateToIso(item.Date);

    if (!Number.isFinite(rate) || rate <= 0) continue;

    await saveRateToDb(item.Ccy, rate, rateDate);

    const prevRateFromApi = Number((rate - apiDiff).toFixed(4));

    parsed[item.Ccy] = {
      currency: item.Ccy,
      rate,
      apiDiff,
      prevRateFromApi: prevRateFromApi > 0 ? prevRateFromApi : null,
      rateDate,
      fetchedAt: now,
    };

    if (!latestDate || rateDate > latestDate) latestDate = rateDate;
  }

  if (Object.keys(parsed).length === 0) {
    throw new Error('API не вернул поддерживаемые валюты (USD, EUR, RUB)');
  }

  const dbSnapshot = await getRatesFromDb();
  const rates = {};

  for (const ccy of TRACKED_CURRENCIES) {
    const item = parsed[ccy];
    if (!item) continue;

    const dbPrev = dbSnapshot?.rates?.[ccy]?.previousRate ?? null;
    const previousRate = dbPrev !== null ? dbPrev : item.prevRateFromApi;
    const diff =
      previousRate !== null ? Number((item.rate - previousRate).toFixed(4)) : item.apiDiff;
    const diffPercent =
      previousRate && previousRate > 0 ? Number(((diff / previousRate) * 100).toFixed(3)) : 0;

    rates[ccy] = {
      currency: ccy,
      rate: item.rate,
      previousRate,
      diff,
      diffPercent,
      rateDate: item.rateDate,
      fetchedAt: item.fetchedAt,
    };
  }

  const result = {
    rates,
    rateDate: latestDate,
    fetchedAt: now,
    isStale: false,
  };

  memoryCache = result;
  memoryCacheAt = Date.now();
  return result;
}

/**
 * Возвращает актуальные курсы: из кэша, из API ЦБ РУз или (при недоступности API)
 * последние сохранённые курсы из MongoDB с флагом isStale = true.
 */
export async function getLatestRates({ forceRefresh = false } = {}) {
  if (!forceRefresh && memoryCache && Date.now() - memoryCacheAt < CACHE_TTL_MS) {
    return memoryCache;
  }

  try {
    return await fetchAndStoreLatestRates();
  } catch (err) {
    console.error('[CurrencyService] Ошибка получения курсов из API:', err.message);
    const fallback = await getRatesFromDb();
    if (fallback) {
      return fallback;
    }
    return null;
  }
}

/**
 * Вычисляет курс любой пары валют (например USD -> EUR, UZS -> USD, RUB -> EUR).
 */
export function getPairRate(baseCurrency, quoteCurrency, ratesMap) {
  if (!ratesMap || baseCurrency === quoteCurrency) return 1;
  const baseInUzs = baseCurrency === 'UZS' ? 1 : Number(ratesMap?.[baseCurrency]?.rate);
  const quoteInUzs = quoteCurrency === 'UZS' ? 1 : Number(ratesMap?.[quoteCurrency]?.rate);
  if (!Number.isFinite(baseInUzs) || !Number.isFinite(quoteInUzs) || quoteInUzs <= 0) {
    return null;
  }
  return baseInUzs / quoteInUzs;
}

/**
 * Вычисляет предыдущий курс пары валют (для расчёта изменения).
 */
export function getPreviousPairRate(baseCurrency, quoteCurrency, ratesMap) {
  if (!ratesMap || baseCurrency === quoteCurrency) return 1;
  const basePrev =
    baseCurrency === 'UZS'
      ? 1
      : Number(ratesMap?.[baseCurrency]?.previousRate ?? ratesMap?.[baseCurrency]?.rate);
  const quotePrev =
    quoteCurrency === 'UZS'
      ? 1
      : Number(ratesMap?.[quoteCurrency]?.previousRate ?? ratesMap?.[quoteCurrency]?.rate);
  if (!Number.isFinite(basePrev) || !Number.isFinite(quotePrev) || quotePrev <= 0) {
    return null;
  }
  return basePrev / quotePrev;
}

/**
 * Конвертирует сумму из одной валюты во все остальные поддерживаемые валюты.
 */
export function convertAmount(amount, fromCurrency, ratesMap) {
  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    throw new Error('Некорректная сумма для конвертации');
  }

  let amountInUzs;
  if (fromCurrency === 'UZS') {
    amountInUzs = numAmount;
  } else {
    const fromRate = ratesMap?.[fromCurrency]?.rate;
    if (!fromRate) throw new Error(`Курс для валюты ${fromCurrency} недоступен`);
    amountInUzs = numAmount * fromRate;
  }

  const allCurrencies = ['UZS', 'RUB', 'EUR', 'USD'];
  const conversions = [];

  for (const target of allCurrencies) {
    if (target === fromCurrency) continue;
    let converted;
    if (target === 'UZS') {
      converted = amountInUzs;
    } else {
      const targetRate = ratesMap?.[target]?.rate;
      if (!targetRate) continue;
      converted = amountInUzs / targetRate;
    }
    conversions.push({
      currency: target,
      amount: converted,
    });
  }

  return conversions;
}

/**
 * Загружает реальную историю курса валюты за N дней (7, 30, 90).
 * Использует MongoDB + дозагружает недостающие реальные даты из архивного API ЦБ РУз.
 */
export async function getHistoricalRates(currency, days) {
  if (!TRACKED_CURRENCIES.includes(currency)) {
    return [];
  }

  const step = days <= 7 ? 1 : days <= 30 ? 2 : 6;
  const targetDates = [];
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - days);
  const startIso = toIsoDate(startDate);

  for (let offset = days - 1; offset >= 0; offset -= step) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    targetDates.push(toIsoDate(d));
  }
  const todayIso = toIsoDate(today);
  if (targetDates[targetDates.length - 1] !== todayIso) {
    targetDates.push(todayIso);
  }

  const existingDocs = await ExchangeRate.find({
    currency,
    rate_date: { $gte: startIso },
  })
    .sort({ rate_date: 1 })
    .lean();

  const existingDates = new Set(existingDocs.map((r) => r.rate_date));
  const missingDates = targetDates.filter((d) => !existingDates.has(d));

  if (missingDates.length > 0) {
    const batchSize = 5;
    for (let i = 0; i < missingDates.length; i += batchSize) {
      const batch = missingDates.slice(i, i + batchSize);
      await Promise.allSettled(
        batch.map(async (isoDate) => {
          try {
            const url = `${CBU_ARCHIVE_URL}/${currency}/${isoDate}/`;
            const res = await axios.get(url, { timeout: 8000 });
            const item = Array.isArray(res.data) ? res.data[0] : null;
            if (!item || !item.Rate) return;
            const nominal = Number(item.Nominal) || 1;
            const rate = Number((Number(item.Rate) / nominal).toFixed(4));
            const actualDate = parseCbuDateToIso(item.Date);
            if (Number.isFinite(rate) && rate > 0) {
              await saveRateToDb(currency, rate, actualDate);
            }
          } catch {
            // Пропускаем конкретную дату при сетевой ошибке
          }
        })
      );
    }
  }

  const finalDocs = await ExchangeRate.find({
    currency,
    rate_date: { $gte: startIso },
  })
    .sort({ rate_date: 1 })
    .lean();

  return finalDocs.map((row, idx, arr) => {
    const rate = Number(row.rate);
    const prevRate = idx > 0 ? Number(arr[idx - 1].rate) : null;
    const diff = prevRate !== null ? Number((rate - prevRate).toFixed(4)) : 0;
    return {
      rateDate: row.rate_date,
      rate,
      diff,
    };
  });
}

/**
 * Генерирует красивый график динамики курса (PNG Buffer) через QuickChart API.
 * При недоступности сервиса возвращает null (бот отправит текстовый отчёт).
 */
export async function generateHistoryChart(currency, days, historyRows) {
  if (!historyRows || historyRows.length < 2) return null;

  const labels = historyRows.map((r) => formatDate(r.rateDate).slice(0, 5));
  const values = historyRows.map((r) => r.rate);

  const first = values[0];
  const last = values[values.length - 1];
  const isUp = last >= first;
  const lineColor = isUp ? '#10b981' : '#f43f5e';
  const fillColor = isUp ? 'rgba(16, 185, 129, 0.18)' : 'rgba(244, 63, 94, 0.18)';

  const chartConfig = {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: `${currency} / UZS (${days}d)`,
          data: values,
          borderColor: lineColor,
          backgroundColor: fillColor,
          borderWidth: 3,
          pointRadius: values.length > 20 ? 2 : 4,
          pointBackgroundColor: '#ffffff',
          pointBorderColor: lineColor,
          fill: true,
          tension: 0.25,
        },
      ],
    },
    options: {
      legend: {
        labels: { fontColor: '#e2e8f0', fontSize: 14 },
      },
      title: {
        display: true,
        text: `${currency} / UZS — ${days} days`,
        fontColor: '#f8fafc',
        fontSize: 18,
      },
      scales: {
        xAxes: [
          {
            ticks: { fontColor: '#94a3b8', maxTicksLimit: 8 },
            gridLines: { color: 'rgba(148, 163, 184, 0.12)' },
          },
        ],
        yAxes: [
          {
            ticks: { fontColor: '#94a3b8' },
            gridLines: { color: 'rgba(148, 163, 184, 0.12)' },
          },
        ],
      },
    },
  };

  try {
    const res = await axios.post(
      QUICKCHART_URL,
      {
        width: 800,
        height: 420,
        backgroundColor: '#0f172a',
        format: 'png',
        chart: chartConfig,
      },
      {
        responseType: 'arraybuffer',
        timeout: 12000,
      }
    );
    return Buffer.from(res.data);
  } catch (err) {
    console.warn('[CurrencyService] Не удалось сгенерировать график:', err.message);
    return null;
  }
}
