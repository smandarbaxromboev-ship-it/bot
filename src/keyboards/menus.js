import { Markup } from 'telegraf';
import { getLocale } from '../locales/index.js';

/**
 * Создаёт inline-кнопку с опциональным цветным стилем Telegram Bot API
 * ('primary' — синий, 'success' — зелёный, 'danger' — красный).
 * Если API не поддерживает style, telegram.js автоматически откатится к обычной кнопке.
 */
function btn(text, callback_data, style = null) {
  const button = { text, callback_data };
  if (style) button.style = style;
  return button;
}

function inline(rows) {
  return {
    reply_markup: {
      inline_keyboard: rows,
    },
  };
}

export function mainMenuKeyboard(lang = 'ru') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn(b.converter, 'menu:converter', 'primary'), btn(b.allRates, 'menu:rates', 'primary')],
    [btn(b.alerts, 'menu:alerts', 'primary'), btn(b.history, 'menu:history', 'primary')],
    [btn(b.profile, 'menu:profile'), btn(b.settings, 'menu:settings')],
    [btn(b.language, 'menu:language')],
  ]);
}

export function mainReplyKeyboard(lang = 'ru') {
  const b = getLocale(lang).buttons;
  return Markup.keyboard([
    [b.converter, b.allRates],
    [b.alerts, b.history],
    [b.settings, b.mainMenu],
  ]).resize();
}

export function languageKeyboard(prefix = 'reg_lang', showNav = false, backAction = 'menu:main', lang = 'ru') {
  const b = getLocale(lang).buttons;
  const rows = [
    [btn('🇷🇺 Русский', `${prefix}:ru`, 'primary')],
    [btn('🇺🇿 O‘zbekcha', `${prefix}:uz`, 'primary')],
    [btn('🇬🇧 English', `${prefix}:en`, 'primary')],
  ];
  if (showNav) {
    rows.push([btn(b.back, backAction), btn(b.mainMenu, 'menu:main')]);
  }
  return inline(rows);
}

export function converterCurrencyKeyboard(lang = 'ru') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn('🇺🇿 UZS', 'conv:ccy:UZS', 'primary'), btn('🇷🇺 RUB', 'conv:ccy:RUB', 'primary')],
    [btn('🇪🇺 EUR', 'conv:ccy:EUR', 'primary'), btn('🇺🇸 USD', 'conv:ccy:USD', 'primary')],
    [btn(b.back, 'menu:main'), btn(b.mainMenu, 'menu:main')],
  ]);
}

export function cancelInputKeyboard(lang = 'ru', backAction = 'menu:main') {
  const b = getLocale(lang).buttons;
  return inline([[btn(b.back, backAction), btn(b.mainMenu, 'menu:main')]]);
}

export function converterResultKeyboard(lang = 'ru', sourceCurrency = 'USD') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn(b.newConversion, 'menu:converter', 'primary')],
    [btn(b.watchRate, `alert:base:${sourceCurrency}`, 'success')],
    [btn(b.mainMenu, 'menu:main')],
  ]);
}

export function allRatesKeyboard(lang = 'ru', activeBase = 'USD') {
  const b = getLocale(lang).buttons;
  const bases = [
    { code: 'UZS', flag: '🇺🇿' },
    { code: 'USD', flag: '🇺🇸' },
    { code: 'EUR', flag: '🇪🇺' },
    { code: 'RUB', flag: '🇷🇺' },
  ];

  const baseRow1 = bases.slice(0, 2).map((c) =>
    btn(
      activeBase === c.code ? `✅ ${c.flag} ${c.code}` : `${c.flag} ${c.code}`,
      `rates:base:${c.code}`,
      activeBase === c.code ? 'success' : 'primary'
    )
  );
  const baseRow2 = bases.slice(2, 4).map((c) =>
    btn(
      activeBase === c.code ? `✅ ${c.flag} ${c.code}` : `${c.flag} ${c.code}`,
      `rates:base:${c.code}`,
      activeBase === c.code ? 'success' : 'primary'
    )
  );

  return inline([
    baseRow1,
    baseRow2,
    [btn(b.refresh, `rates:refresh:${activeBase}`, 'primary')],
    [btn(b.converter, 'menu:converter'), btn(b.alerts, `alert:base:${activeBase}`)],
    [btn(b.mainMenu, 'menu:main')],
  ]);
}

export function alertsMainKeyboard(lang = 'ru') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn(b.enableAlerts, 'alert:enable', 'success'), btn(b.disableAlerts, 'alert:disable', 'danger')],
    [btn(b.addAlert, 'alert:add', 'primary'), btn(b.myAlerts, 'alert:list', 'primary')],
    [btn(b.mainMenu, 'menu:main')],
  ]);
}

export function allCurrenciesKeyboard(lang = 'ru', prefix = 'alert:base', backAction = 'menu:alerts') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn('🇺🇿 UZS', `${prefix}:UZS`, 'primary'), btn('🇷🇺 RUB', `${prefix}:RUB`, 'primary')],
    [btn('🇪🇺 EUR', `${prefix}:EUR`, 'primary'), btn('🇺🇸 USD', `${prefix}:USD`, 'primary')],
    [btn(b.back, backAction), btn(b.mainMenu, 'menu:main')],
  ]);
}

export function quoteCurrencyKeyboard(lang = 'ru', baseCurrency = 'USD') {
  const t = getLocale(lang);
  const b = t.buttons;
  const others = ['UZS', 'USD', 'EUR', 'RUB'].filter((c) => c !== baseCurrency);

  const rows = [];
  for (let i = 0; i < others.length; i += 2) {
    const pair = others.slice(i, i + 2).map((code) => {
      const info = t.currencies[code];
      return btn(`${info.flag} ${code}`, `alert:pair:${baseCurrency}:${code}`, 'primary');
    });
    rows.push(pair);
  }
  rows.push([btn(b.back, 'alert:add'), btn(b.mainMenu, 'menu:main')]);
  return inline(rows);
}

export function trackedCurrencyKeyboard(lang = 'ru', prefix = 'hist:ccy', backAction = 'menu:main') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn('🇺🇸 USD', `${prefix}:USD`, 'primary'), btn('🇪🇺 EUR', `${prefix}:EUR`, 'primary')],
    [btn('🇷🇺 RUB', `${prefix}:RUB`, 'primary')],
    [btn(b.back, backAction), btn(b.mainMenu, 'menu:main')],
  ]);
}

export function alertTypeKeyboard(lang = 'ru', baseCurrency = 'USD', quoteCurrency = 'UZS') {
  const b = getLocale(lang).buttons;
  return inline([
    [
      btn(b.alertIncrease, `alert:type:${baseCurrency}:${quoteCurrency}:increase`, 'success'),
      btn(b.alertDecrease, `alert:type:${baseCurrency}:${quoteCurrency}:decrease`, 'danger'),
    ],
    [btn(b.alertAny, `alert:type:${baseCurrency}:${quoteCurrency}:any`, 'primary')],
    [btn(b.alertTarget, `alert:type:${baseCurrency}:${quoteCurrency}:target`, 'primary')],
    [btn(b.disableAllAlerts, 'alert:disable', 'danger')],
    [btn(b.back, `alert:base:${baseCurrency}`), btn(b.mainMenu, 'menu:main')],
  ]);
}

export function alertConditionKeyboard(lang = 'ru', baseCurrency = 'USD', quoteCurrency = 'UZS') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn(b.condGte, `alert:cond:${baseCurrency}:${quoteCurrency}:gte`, 'success')],
    [btn(b.condLte, `alert:cond:${baseCurrency}:${quoteCurrency}:lte`, 'danger')],
    [btn(b.back, `alert:pair:${baseCurrency}:${quoteCurrency}`), btn(b.mainMenu, 'menu:main')],
  ]);
}

export function alertFrequencyKeyboard(lang = 'ru', backAction = 'menu:alerts') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn(b.freqOnChange, 'alert:freq:on_change', 'primary')],
    [btn(b.freqDaily, 'alert:freq:daily', 'primary')],
    [btn(b.freqThreshold, 'alert:freq:threshold_only', 'primary')],
    [btn(b.back, backAction), btn(b.mainMenu, 'menu:main')],
  ]);
}

export function alertsListKeyboard(lang = 'ru', alerts = []) {
  const t = getLocale(lang);
  const b = t.buttons;
  const rows = [];

  for (const a of alerts) {
    const baseCcy = t.currencies[a.currency];
    const quoteCode = a.quote_currency || 'UZS';
    const statusIcon = a.enabled ? '🟢' : '⏸';
    const shortType =
      a.alert_type === 'target'
        ? `${a.condition === 'gte' ? '≥' : '≤'}${Number(a.target_rate)}`
        : a.alert_type === 'increase'
          ? '📈'
          : a.alert_type === 'decrease'
            ? '📉'
            : '📊';

    rows.push([
      btn(`${statusIcon} ${baseCcy.flag} ${a.currency}/${quoteCode} ${shortType}`, `alert:toggle:${a.id}`),
      btn(b.deleteAlert, `alert:delete:${a.id}`, 'danger'),
    ]);
  }

  rows.push([btn(b.addAlert, 'alert:add', 'success')]);
  if (alerts.length > 0) {
    rows.push([btn(b.disableAllAlerts, 'alert:disable', 'danger')]);
  }
  rows.push([btn(b.back, 'menu:alerts'), btn(b.mainMenu, 'menu:main')]);
  return inline(rows);
}

export function alertNotificationKeyboard(lang = 'ru', currency = 'USD') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn(b.convertNow, `conv:ccy:${currency}`, 'primary')],
    [btn(b.disableAllAlerts, 'alert:disable', 'danger')],
  ]);
}

export function historyPeriodKeyboard(lang = 'ru', currency = 'USD') {
  const b = getLocale(lang).buttons;
  return inline([
    [
      btn(b.period7, `hist:period:${currency}:7`, 'primary'),
      btn(b.period30, `hist:period:${currency}:30`, 'primary'),
      btn(b.period90, `hist:period:${currency}:90`, 'primary'),
    ],
    [btn(b.back, 'menu:history'), btn(b.mainMenu, 'menu:main')],
  ]);
}

export function historyAfterReportKeyboard(lang = 'ru', currency = 'USD') {
  const b = getLocale(lang).buttons;
  return inline([
    [
      btn(b.period7, `hist:period:${currency}:7`),
      btn(b.period30, `hist:period:${currency}:30`),
      btn(b.period90, `hist:period:${currency}:90`),
    ],
    [btn(b.back, 'menu:history'), btn(b.mainMenu, 'menu:main')],
  ]);
}

export function settingsKeyboard(lang = 'ru') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn(b.editName, 'settings:name', 'primary')],
    [btn(b.editLanguage, 'settings:language', 'primary')],
    [btn(b.manageAlerts, 'menu:alerts', 'primary')],
    [btn(b.defaultCurrency, 'settings:default_ccy', 'primary')],
    [btn(b.mainMenu, 'menu:main')],
  ]);
}

export function defaultCurrencyKeyboard(lang = 'ru') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn('🇺🇿 UZS', 'settings:set_ccy:UZS', 'primary'), btn('🇷🇺 RUB', 'settings:set_ccy:RUB', 'primary')],
    [btn('🇪🇺 EUR', 'settings:set_ccy:EUR', 'primary'), btn('🇺🇸 USD', 'settings:set_ccy:USD', 'primary')],
    [btn(b.back, 'menu:settings'), btn(b.mainMenu, 'menu:main')],
  ]);
}

export function profileKeyboard(lang = 'ru') {
  const b = getLocale(lang).buttons;
  return inline([
    [btn(b.settings, 'menu:settings', 'primary'), btn(b.alerts, 'menu:alerts', 'primary')],
    [btn(b.mainMenu, 'menu:main')],
  ]);
}
