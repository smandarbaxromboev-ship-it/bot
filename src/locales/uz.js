const uz = {
  langName: '🇺🇿 O‘zbekcha',
  currencies: {
    UZS: { flag: '🇺🇿', code: 'UZS', name: 'O‘zbek so‘mi' },
    RUB: { flag: '🇷🇺', code: 'RUB', name: 'Rossiya rubli' },
    EUR: { flag: '🇪🇺', code: 'EUR', name: 'Yevro' },
    USD: { flag: '🇺🇸', code: 'USD', name: 'AQSH dollari' },
  },
  buttons: {
    converter: '💱 Konverter',
    allRates: '📊 Valyuta kurslari',
    alerts: '🔔 Bildirishnomalar',
    history: '📈 Kurslar tarixi',
    profile: '👤 Profil',
    settings: '⚙️ Sozlamalar',
    language: '🌐 Tilni o‘zgartirish',
    back: '⬅️ Orqaga',
    mainMenu: '🏠 Bosh menyu',
    refresh: '🔄 Yangilash',
    cancel: '❌ Bekor qilish',
    newConversion: '🔄 Yangi konvertatsiya',
    watchRate: '🔔 Kursni kuzatish',
    enableAlerts: '✅ Yoqish',
    disableAlerts: '❌ O‘chirish',
    disableAllAlerts: '🔕 Bildirishnomalarni o‘chirish',
    myAlerts: '📋 Mening bildirishnomalarim',
    addAlert: '➕ Bildirishnoma qo‘shish',
    alertIncrease: '📈 Kurs oshganda',
    alertDecrease: '📉 Kurs tushganda',
    alertAny: '📊 Har qanday o‘zgarishda',
    alertTarget: '🎯 Maqsadli kursga yetganda',
    condGte: '⬆️ Ko‘rsatilgandan yuqori yoki teng',
    condLte: '⬇️ Ko‘rsatilgandan past yoki teng',
    freqOnChange: '⚡ Kurs o‘zgarganda',
    freqDaily: '📅 Kuniga bir marta',
    freqThreshold: '🎯 Faqat chegara kesilganda',
    deleteAlert: '🗑 O‘chirish',
    toggleAlertOn: '✅ Yoniq',
    toggleAlertOff: '⏸ O‘chiq',
    editName: '👤 Ismni o‘zgartirish',
    editLanguage: '🌐 Tilni o‘zgartirish',
    manageAlerts: '🔔 Bildirishnomalarni boshqarish',
    defaultCurrency: '💱 Asosiy valyuta',
    period7: '📅 7 kun',
    period30: '📅 30 kun',
    period90: '📅 90 kun',
    convertNow: '💱 Konvertatsiya qilish',
  },
  registration: {
    welcome:
      '👋 <b>Currency Alert Bot’ga xush kelibsiz!</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      '💱 Tezkor valyuta konverteri\n' +
      '📊 O‘zbekiston Markaziy bankining rasmiy kurslari\n' +
      '🔔 Kurs o‘zgarishi haqida aqlli bildirishnomalar\n' +
      '📈 Kurslar tarixi va grafiklar\n' +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      '🌐 <b>1-qadam (jami 2):</b> Qulay tilni tanlang:',
    askName:
      '✅ Til tanlandi: <b>🇺🇿 O‘zbekcha</b>\n\n' +
      '👤 <b>2-qadam (jami 2):</b> Sizga qanday murojaat qilaylik?\n' +
      'Ismingizni kiriting (2 dan 50 belgigacha):',
    invalidName:
      '⚠️ Ism <b>2 dan 50 belgigacha</b> bo‘lishi kerak va bo‘sh bo‘lmasligi lozim.\n' +
      'Iltimos, ismingizni qayta kiriting:',
    success: (name) =>
      '🎉 <b>Ro‘yxatdan o‘tish muvaffaqiyatli yakunlandi!</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `👤 Tanishganimdan xursandman, <b>${name}</b>!\n` +
      'Sozlamalaringiz saqlandi. Endi botning barcha imkoniyatlaridan foydalanishingiz mumkin.\n' +
      '━━━━━━━━━━━━━━━━━━',
  },
  menu: {
    title: (name) =>
      '🏦 <b>CURRENCY ALERT BOT</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `👋 Assalomu alaykum, <b>${name}</b>!\n` +
      'Quyidagi menyudan kerakli bo‘limni tanlang:\n' +
      '━━━━━━━━━━━━━━━━━━',
    replyMenuHint: '📌 Tezkor menyu faol.',
  },
  converter: {
    chooseCurrency:
      '💱 <b>VALYUTA KONVERTERI</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      'Hisoblash uchun boshlang‘ich valyutani tanlang:',
    enterAmount: (currencyLabel) =>
      '💱 <b>VALYUTA KONVERTERI</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Tanlangan valyuta: <b>${currencyLabel}</b>\n\n` +
      '💰 Konvertatsiya qilish uchun summani kiriting\n' +
      '<i>Masalan: 1000000 yoki 250.50</i>',
    invalidAmount:
      '❌ <b>Noto‘g‘ri summa!</b>\n\n' +
      'Iltimos, noldan katta musbat son kiriting.\n' +
      '<i>Masalan: 1 000 000 yoki 150.75</i>',
    result: ({ sourceFlag, sourceCode, formattedAmount, lines, rateDate, fetchedTime, isStale }) =>
      '💱 <b>VALYUTA KONVERTATSIYASI</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `💰 Summa: <b>${sourceFlag} ${formattedAmount} ${sourceCode}</b>\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      `${lines.join('\n')}\n\n` +
      `📅 Kurs yangilangan sana: <b>${rateDate}</b>\n` +
      `🕐 Ma’lumot olingan vaqt: <b>${fetchedTime}</b>` +
      (isStale
        ? '\n\n⚠️ <i>API vaqtincha mavjud emas. Oxirgi saqlangan kurslar ko‘rsatilmoqda.</i>'
        : '') +
      '\n━━━━━━━━━━━━━━━━━━',
  },
  rates: {
    title: '📊 <b>VALYUTA KURSLARI</b>',
    subtitle: 'O‘zbekiston Respublikasi Markaziy bankining rasmiy kurslari',
    dateLabel: '📅 Kurs amal qilish sanasi',
    updatedLabel: '🕐 Yangilangan vaqt',
    staleWarning:
      '⚠️ <b>Diqqat:</b> Valyuta API vaqtincha ishlamayapti.\n' +
      'Oxirgi muvaffaqiyatli yangilangan ma’lumotlar ko‘rsatilmoqda — ular eskirgan bo‘lishi mumkin.',
    noData:
      '❌ <b>Valyuta kurslarini olib bo‘lmadi.</b>\n\n' +
      'Markaziy bank API vaqtincha mavjud emas va bazada saqlangan ma’lumotlar yo‘q. Keyinroq urinib ko‘ring.',
    refreshedToast: '✅ Kurslar yangilandi',
    cachedToast: '⚠️ Saqlangan kurslar ko‘rsatildi',
    unchanged: 'o‘zgarishsiz',
  },
  alerts: {
    menuTitle: (enabled, count) =>
      '🔔 <b>KURSLAR HAQIDA BILDIRISHNOMALAR</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Holati: ${enabled ? '🟢 <b>Yoqilgan</b>' : '🔴 <b>O‘chirilgan</b>'}\n` +
      `Faol qoidalar: <b>${count}</b>\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      'Avtomatik bildirishnomalarni qabul qilasizmi?',
    enabledSuccess:
      '🔔 <b>Bildirishnomalar yoqildi!</b>\n\n' +
      'Endi kuzatmoqchi bo‘lgan valyutangizni tanlang:',
    disabledSuccess:
      '🔕 <b>Barcha bildirishnomalar o‘chirildi.</b>\n\n' +
      'Endi avtomatik xabarlar kelmaydi. Ularni istalgan vaqtda qayta yoqishingiz mumkin.',
    chooseCurrency:
      '🔔 <b>BILDIRISHNOMA SOZLASH</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      '1-qadam: Asosiy valyutani tanlang:',
    chooseQuoteCurrency: (baseLabel) =>
      '🔔 <b>BILDIRISHNOMA SOZLASH</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Asosiy valyuta: <b>${baseLabel}</b>\n\n` +
      '2-qadam: Qaysi valyutaga nisbatan kursni kuzatasiz?',
    chooseType: (pairLabel) =>
      '🔔 <b>BILDIRISHNOMA SOZLASH</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Juftlik: <b>${pairLabel}</b>\n\n` +
      '3-qadam: Bildirishnoma turini tanlang:',
    chooseCondition: (pairLabel) =>
      '🎯 <b>MAQSADLI KURS</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Juftlik: <b>${pairLabel}</b>\n\n` +
      'Ishga tushish shartini tanlang:',
    enterTarget: (pairLabel, currentRate, conditionText, quoteCode = 'UZS') =>
      '🎯 <b>MAQSADLI KURS</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Juftlik: <b>${pairLabel}</b>\n` +
      `Shart: <b>${conditionText}</b>\n` +
      (currentRate ? `Joriy kurs: <b>1 = ${currentRate} ${quoteCode}</b>\n` : '') +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      `💰 Kerakli kurs qiymatini <b>${quoteCode}</b> da kiriting:\n` +
      `<i>Masalan: ${currentRate || '13000'}</i>`,
    invalidTarget:
      '❌ <b>Noto‘g‘ri kurs qiymati!</b>\n\n' +
      'Iltimos, musbat son kiriting.\n' +
      '<i>Masalan: 13000 yoki 0.92</i>',
    chooseFrequency: (summary) =>
      '⏱ <b>BILDIRISHNOMA CHASTOTASI</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `${summary}\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      'Ushbu bildirishnoma qanchalik tez-tez yuborilsin?',
    saved: (summary) =>
      '✅ <b>Bildirishnoma muvaffaqiyatli saqlandi!</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `${summary}\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      'Shart bajarilganda bot sizga avtomatik xabar yuboradi.',
    listHeader: '📋 <b>SIZNING BILDIRISHNOMALARINGIZ</b>\n\n━━━━━━━━━━━━━━━━━━\n',
    listEmpty:
      '📋 <b>SIZNING BILDIRISHNOMALARINGIZ</b>\n\n' +
      'Sizda hozircha sozlangan bildirishnomalar yo‘q.\n' +
      'Birinchi qoidani yaratish uchun «➕ Bildirishnoma qo‘shish» tugmasini bosing.',
    deletedToast: '🗑 Bildirishnoma o‘chirildi',
    toggledToast: (enabled) => (enabled ? '✅ Bildirishnoma yoqildi' : '⏸ Bildirishnoma to‘xtatildi'),
    types: {
      increase: '📈 Kurs oshganda',
      decrease: '📉 Kurs tushganda',
      any: '📊 Har qanday o‘zgarishda',
      target: '🎯 Maqsadli kurs',
    },
    conditions: {
      gte: 'yuqori yoki teng',
      lte: 'past yoki teng',
    },
    frequencies: {
      on_change: 'kurs o‘zgarganda',
      daily: 'kuniga bir marta',
      threshold_only: 'faqat chegara kesilganda',
    },
    notification: {
      growthTitle: (ccyName) => `📈 <b>Kurs (${ccyName}) oshdi!</b>`,
      declineTitle: (ccyName) => `📉 <b>Kurs (${ccyName}) tushdi!</b>`,
      targetTitle: (ccyName) => `🎯 <b>Maqsadli kursga (${ccyName}) yetildi!</b>`,
      prevRate: 'Oldingi kurs',
      newRate: 'Yangi kurs',
      targetRate: 'Maqsadli kurs',
      diff: 'O‘zgarish',
      diffPercent: 'Foizda o‘zgarish',
      date: 'Sana',
    },
  },
  history: {
    chooseCurrency:
      '📈 <b>KURSLAR TARIXI</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      'Dinamikani ko‘rish uchun valyutani tanlang:',
    choosePeriod: (currencyLabel) =>
      '📈 <b>KURSLAR TARIXI</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Valyuta: <b>${currencyLabel}</b>\n\n` +
      'Davrni tanlang:',
    loading: '⏳ Tarixiy ma’lumotlar yuklanmoqda va grafik chizilmoqda...',
    notEnoughData: (currencyLabel, days) =>
      '📉 <b>MA’LUMOTLAR YETARLI EMAS</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `Valyuta: <b>${currencyLabel}</b>\n` +
      `Davr: <b>${days} kun</b>\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      'Afsuski, ushbu davr uchun yetarli tarixiy ma’lumotlar topilmadi. Keyinroq urinib ko‘ring.',
    report: ({ currencyLabel, days, maxRate, maxDate, minRate, minDate, rowsText, totalCount }) =>
      `📈 <b>KURS TARIXI: ${currencyLabel}</b>\n` +
      `📅 Davr: <b>${days} kun</b> (yozuvlar: ${totalCount})\n` +
      '━━━━━━━━━━━━━━━━━━\n' +
      `🔺 Eng yuqori: <b>${maxRate} UZS</b> (${maxDate})\n` +
      `🔻 Eng past: <b>${minRate} UZS</b> (${minDate})\n` +
      '━━━━━━━━━━━━━━━━━━\n\n' +
      `${rowsText}`,
  },
  profile: {
    card: ({ name, languageLabel, defaultCurrency, notificationsEnabled, alertsCount, createdAt }) =>
      '👤 <b>FOYDALANUVCHI PROFILI</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      `📛 Ism: <b>${name}</b>\n` +
      `🌐 Til: <b>${languageLabel}</b>\n` +
      `💱 Asosiy valyuta: <b>${defaultCurrency}</b>\n` +
      `🔔 Bildirishnomalar: ${notificationsEnabled ? '🟢 <b>Yoqilgan</b>' : '🔴 <b>O‘chirilgan</b>'}\n` +
      `📋 Faol qoidalar: <b>${alertsCount}</b>\n` +
      `📅 Ro‘yxatdan o‘tgan: <b>${createdAt}</b>\n` +
      '━━━━━━━━━━━━━━━━━━',
  },
  settings: {
    title:
      '⚙️ <b>PROFIL SOZLAMALARI</b>\n\n' +
      '━━━━━━━━━━━━━━━━━━\n' +
      'O‘zgartirmoqchi bo‘lgan bo‘limni tanlang:',
    askNewName:
      '👤 <b>ISMNI O‘ZGARTIRISH</b>\n\n' +
      'Yangi ismni kiriting (2 dan 50 belgigacha):',
    nameUpdated: (name) => `✅ Ism muvaffaqiyatli yangilandi: <b>${name}</b>`,
    chooseLanguage:
      '🌐 <b>TILNI TANLASH</b>\n\n' +
      'Interfeys tilini tanlang:',
    languageUpdated: '✅ Interfeys tili muvaffaqiyatli o‘zgartirildi: <b>🇺🇿 O‘zbekcha</b>!',
    chooseDefaultCurrency:
      '💱 <b>ASOSIY VALYUTA</b>\n\n' +
      'Standart valyutani tanlang:',
    defaultCurrencyUpdated: (label) => `✅ Asosiy valyuta o‘zgartirildi: <b>${label}</b>`,
  },
  errors: {
    generic: '❌ Xatolik yuz berdi. Iltimos, birozdan so‘ng qayta urinib ko‘ring.',
    dbUnavailable: '⚠️ Ma’lumotlar bazasi vaqtincha mavjud emas. Birozdan so‘ng qayta urinib ko‘ring.',
    notRegistered: '👋 Ishni boshlash uchun /start buyrug‘ini bosing.',
  },
  stickerHelper: (fileId) =>
    '🧩 <b>Stiker file_id olindi:</b>\n\n' +
    `<code>${fileId}</code>\n\n` +
    'Ushbu ID ni <code>.env</code> yoki <code>assets/stickers/stickerIds.js</code> fayliga qo‘shishingiz mumkin.',
};

export default uz;
