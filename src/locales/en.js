const en = {
  langName: '🇬🇧 English',
  currencies: {
    UZS: { flag: '🇺🇿', code: 'UZS', name: 'Uzbek Som' },
    RUB: { flag: '🇷🇺', code: 'RUB', name: 'Russian Ruble' },
    EUR: { flag: '🇪🇺', code: 'EUR', name: 'Euro' },
    USD: { flag: '🇺🇸', code: 'USD', name: 'US Dollar' },
  },
  buttons: {
    converter: '💱 Converter',
    allRates: '📊 Exchange Rates',
    alerts: '🔔 Alerts',
    history: '📈 History',
    profile: '👤 Profile',
    settings: '⚙️ Settings',
    language: '🌐 Language',
    back: '⬅️ Back',
    mainMenu: '🏠 Main Menu',
    refresh: '🔄 Refresh',
    cancel: '❌ Cancel',
    newConversion: '🔄 New Conversion',
    watchRate: '🔔 Watch Rate',
    enableAlerts: '✅ Enable',
    disableAlerts: '❌ Disable',
    disableAllAlerts: '🔕 Disable All Alerts',
    myAlerts: '📋 My Alerts',
    addAlert: '➕ Add Alert',
    alertIncrease: '📈 On Increase',
    alertDecrease: '📉 On Decrease',
    alertAny: '📊 Any Change',
    alertTarget: '🎯 Target Rate',
    condGte: '⬆️ Greater or Equal',
    condLte: '⬇️ Less or Equal',
    freqOnChange: '⚡ On Rate Change',
    freqDaily: '📅 Once a Day',
    freqThreshold: '🎯 Threshold Crossing Only',
    deleteAlert: '🗑 Delete',
    toggleAlertOn: '✅ On',
    toggleAlertOff: '⏸ Off',
    editName: '👤 Change Name',
    editLanguage: '🌐 Change Language',
    manageAlerts: '🔔 Manage Alerts',
    defaultCurrency: '💱 Default Currency',
    period7: '📅 7 Days',
    period30: '📅 30 Days',
    period90: '📅 90 Days',
    convertNow: '💱 Convert',
  },
  registration: {
    welcome:
      '👋 <b>Welcome to Currency Alert Bot!</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      '💱 Instant currency converter\n' +
      '📊 Official Central Bank of Uzbekistan rates\n' +
      '🔔 Smart automated rate alerts\n' +
      '📈 Historical rates & charts\n' +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      '🌐 <b>Step 1 of 2:</b> Choose your preferred language:',
    askName:
      '✅ Language selected: <b>🇬🇧 English</b>\n\n' +
      '👤 <b>Step 2 of 2:</b> What should I call you?\n' +
      'Enter your name (2 to 50 characters):',
    invalidName:
      '⚠️ Name must be between <b>2 and 50 characters</b> and not empty.\n' +
      'Please enter your name again:',
    success: (name) =>
      '🎉 <b>Registration completed!</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `👤 Nice to meet you, <b>${name}</b>!\n` +
      'Your profile has been saved. All features are now ready to use.\n' +
      '━━━━━━━━━━━━━━━━━━',
  },
  menu: {
    title: (name) =>
      '🏦 <b>CURRENCY ALERT BOT</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `👋 Hello, <b>${name}</b>!\n` +
      'Choose a section from the menu below:\n' +
      '━━━━━━━━━━━━━━━━━━',
    replyMenuHint: '📌 Quick menu is active.',
  },
  converter: {
    chooseCurrency:
      '💱 <b>CURRENCY CONVERTER</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      'Select the source currency:',
    enterAmount: (currencyLabel) =>
      '💱 <b>CURRENCY CONVERTER</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Selected currency: <b>${currencyLabel}</b>\n\n` +
      '💰 Enter the amount to convert\n' +
      '<i>Example: 1000000 or 250.50</i>',
    invalidAmount:
      '❌ <b>Invalid amount!</b>\n\n' +
      'Please enter a positive number greater than zero.\n' +
      '<i>Example: 1 000 000 or 150.75</i>',
    result: ({ sourceFlag, sourceCode, formattedAmount, lines, rateDate, fetchedTime, isStale }) =>
      '💱 <b>CURRENCY CONVERSION</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `💰 Amount: <b>${sourceFlag} ${formattedAmount} ${sourceCode}</b>\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      `${lines.join('\n')}\n\n` +
      `📅 Rate date: <b>${rateDate}</b>\n` +
      `🕐 Fetched at: <b>${fetchedTime}</b>` +
      (isStale
        ? '\n\n⚠️ <i>API is temporarily unavailable. Showing last saved rates.</i>'
        : '') +
      '\n━━━━━━━━━━━━━━━━━━',
  },
  rates: {
    title: '📊 <b>EXCHANGE RATES</b>',
    subtitle: 'Official rates of the Central Bank of Uzbekistan',
    dateLabel: '📅 Effective rate date',
    updatedLabel: '🕐 Last fetched',
    staleWarning:
      '⚠️ <b>Warning:</b> Currency API is temporarily unavailable.\n' +
      'Showing data from the last successful update — it may be outdated.',
    noData:
      '❌ <b>Unable to fetch exchange rates.</b>\n\n' +
      'The Central Bank API is temporarily unreachable and no cached data exists yet. Please try again later.',
    refreshedToast: '✅ Rates refreshed',
    cachedToast: '⚠️ Showing cached rates',
    unchanged: 'no change',
  },
  alerts: {
    menuTitle: (enabled, count) =>
      '🔔 <b>EXCHANGE RATE ALERTS</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Status: ${enabled ? '🟢 <b>Enabled</b>' : '🔴 <b>Disabled</b>'}\n` +
      `Active rules: <b>${count}</b>\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      'Would you like to receive automatic rate alerts?',
    enabledSuccess:
      '🔔 <b>Alerts enabled!</b>\n\n' +
      'Now choose a currency to track:',
    disabledSuccess:
      '🔕 <b>All alerts disabled.</b>\n\n' +
      'You will no longer receive automatic notifications. You can re-enable them anytime.',
    chooseCurrency:
      '🔔 <b>CONFIGURE ALERT</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      'Step 1: Select base currency:',
    chooseQuoteCurrency: (baseLabel) =>
      '🔔 <b>CONFIGURE ALERT</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Base currency: <b>${baseLabel}</b>\n\n` +
      'Step 2: Select quote currency to compare against:',
    chooseType: (pairLabel) =>
      '🔔 <b>CONFIGURE ALERT</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Pair: <b>${pairLabel}</b>\n\n` +
      'Step 3: Choose the alert trigger:',
    chooseCondition: (pairLabel) =>
      '🎯 <b>TARGET RATE</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Pair: <b>${pairLabel}</b>\n\n` +
      'Select trigger condition:',
    enterTarget: (pairLabel, currentRate, conditionText, quoteCode = 'UZS') =>
      '🎯 <b>TARGET RATE</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Pair: <b>${pairLabel}</b>\n` +
      `Condition: <b>${conditionText}</b>\n` +
      (currentRate ? `Current rate: <b>1 = ${currentRate} ${quoteCode}</b>\n` : '') +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      `💰 Enter your target rate in <b>${quoteCode}</b>:\n` +
      `<i>Example: ${currentRate || '13000'}</i>`,
    invalidTarget:
      '❌ <b>Invalid rate value!</b>\n\n' +
      'Please enter a positive number.\n' +
      '<i>Example: 13000 or 0.92</i>',
    chooseFrequency: (summary) =>
      '⏱ <b>ALERT FREQUENCY</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `${summary}\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      'How often should this alert trigger?',
    saved: (summary) =>
      '✅ <b>Alert saved successfully!</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `${summary}\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      'The bot will notify you automatically when the condition is met.',
    listHeader: '📋 <b>YOUR ALERTS</b>\n\n━━━━━━━━━━━━━━━━━━\n',
    listEmpty:
      '📋 <b>YOUR ALERTS</b>\n\n' +
      'You do not have any configured alerts yet.\n' +
      'Tap "➕ Add Alert" to create your first rule.',
    deletedToast: '🗑 Alert deleted',
    toggledToast: (enabled) => (enabled ? '✅ Alert enabled' : '⏸ Alert paused'),
    types: {
      increase: '📈 On Increase',
      decrease: '📉 On Decrease',
      any: '📊 Any Change',
      target: '🎯 Target Rate',
    },
    conditions: {
      gte: 'greater or equal',
      lte: 'less or equal',
    },
    frequencies: {
      on_change: 'on rate change',
      daily: 'once a day',
      threshold_only: 'threshold crossing only',
    },
    notification: {
      growthTitle: (ccyName) => `📈 <b>${ccyName} rate increased!</b>`,
      declineTitle: (ccyName) => `📉 <b>${ccyName} rate decreased!</b>`,
      targetTitle: (ccyName) => `🎯 <b>Target rate reached (${ccyName})!</b>`,
      prevRate: 'Previous rate',
      newRate: 'New rate',
      targetRate: 'Target rate',
      diff: 'Change',
      diffPercent: 'Percent change',
      date: 'Date',
    },
  },
  history: {
    chooseCurrency:
      '📈 <b>RATE HISTORY</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      'Select a currency to view history:',
    choosePeriod: (currencyLabel) =>
      '📈 <b>RATE HISTORY</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Currency: <b>${currencyLabel}</b>\n\n` +
      'Select a time period:',
    loading: '⏳ Loading historical rates and generating chart...',
    notEnoughData: (currencyLabel, days) =>
      '📉 <b>NOT ENOUGH DATA</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Currency: <b>${currencyLabel}</b>\n` +
      `Period: <b>${days} days</b>\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      'Unfortunately, there are not enough historical records for this period yet. Please try again later.',
    report: ({ currencyLabel, days, maxRate, maxDate, minRate, minDate, rowsText, totalCount }) =>
      `📈 <b>RATE HISTORY: ${currencyLabel}</b>\n` +
      `📅 Period: <b>${days} days</b> (records: ${totalCount})\n` +
      '━━━━━━━━━━━━━━━━━━\n' +
      `🔺 Highest: <b>${maxRate} UZS</b> (${maxDate})\n` +
      `🔻 Lowest: <b>${minRate} UZS</b> (${minDate})\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      `${rowsText}`,
  },
  profile: {
    card: ({ name, languageLabel, defaultCurrency, notificationsEnabled, alertsCount, createdAt }) =>
      '👤 <b>USER PROFILE</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `📛 Name: <b>${name}</b>\n` +
      `🌐 Language: <b>${languageLabel}</b>\n` +
      `💱 Default currency: <b>${defaultCurrency}</b>\n` +
      `🔔 Alerts: ${notificationsEnabled ? '🟢 <b>Enabled</b>' : '🔴 <b>Disabled</b>'}\n` +
      `📋 Active rules: <b>${alertsCount}</b>\n` +
      `📅 Member since: <b>${createdAt}</b>\n` +
      '━━━━━━━━━━━━━━━━━━',
  },
  settings: {
    title:
      '⚙️ <b>PROFILE SETTINGS</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      'Choose a setting to update:',
    askNewName:
      '👤 <b>CHANGE NAME</b>\n\n' +
      'Enter your new name (2 to 50 characters):',
    nameUpdated: (name) => `✅ Name updated successfully: <b>${name}</b>`,
    chooseLanguage:
      '🌐 <b>SELECT LANGUAGE</b>\n\n' +
      'Choose your preferred interface language:',
    languageUpdated: '✅ Interface language changed to <b>🇬🇧 English</b>!',
    chooseDefaultCurrency:
      '💱 <b>DEFAULT CURRENCY</b>\n\n' +
      'Select your default currency:',
    defaultCurrencyUpdated: (label) => `✅ Default currency updated: <b>${label}</b>`,
  },
  errors: {
    generic: '❌ An error occurred. Please try again later.',
    dbUnavailable: '⚠️ Database is temporarily unavailable. Please try again in a moment.',
    notRegistered: '👋 Please press /start to begin.',
  },
  stickerHelper: (fileId) =>
    '🧩 <b>Sticker file_id received:</b>\n\n' +
    `<code>${fileId}</code>\n\n` +
    'You can paste this ID into <code>.env</code> or <code>assets/stickers/stickerIds.js</code>.',
};

export default en;
