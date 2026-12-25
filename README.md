# 💱 Currency Alert Bot (MongoDB + Render)

Полноценный Telegram-бот для отслеживания официальных курсов валют ЦБ Узбекистана (`https://cbu.uz/uz/arkhiv-kursov-valyut/json/`), мгновенной конвертации, просмотра истории с графиками и автоматических уведомлений.

Готов к локальному запуску и деплою на **Render.com** с базой данных **MongoDB** (локально или через **MongoDB Atlas**).

## ✨ Возможности

- 🌐 **3 языка интерфейса:** Русский (`🇷🇺`), O‘zbekcha (`🇺🇿`), English (`🇬🇧`).
- 👤 **Пошаговая регистрация** по Telegram ID с сохранением профиля в MongoDB.
- 💱 **Конвертер валют:** расчёт `UZS`, `RUB`, `EUR`, `USD` по актуальным курсам `cbu.uz`.
- 📊 **Все курсы:** `USD`, `EUR`, `RUB` к `UZS` с индикаторами роста/падения (`📈` / `📉` / `➖`).
- 🔔 **Автоматические уведомления (Alerts):** рост, падение, любое изменение или целевой курс (`≥` / `≤`), защита от спама и дублей после перезапуска.
- 📈 **История курсов:** периоды 7, 30 и 90 дней с максимумом, минимумом и графиком.
- ⚙️ **Профиль и настройки:** имя, язык, валюта по умолчанию, управление уведомлениями.
- 🚀 **Render-ready:** встроенный `render.yaml`, автопереключение в режим **Webhook** на Render (`RENDER_EXTERNAL_URL`) и **Long Polling** локально, а также endpoint `/health`.

---

## 🚀 Деплой на Render.com (пошагово)

### 1. Создайте бесплатную базу в MongoDB Atlas
1. Зарегистрируйтесь на https://www.mongodb.com/atlas (Free Tier M0).
2. Создайте кластер → **Database Access** → создайте пользователя и пароль.
3. В **Network Access** нажмите **Add IP Address** → выберите **Allow Access from Anywhere (`0.0.0.0/0`)** (нужно для Render).
4. Нажмите **Connect → Drivers** и скопируйте строку подключения (`MONGO_URI`), например:
   ```text
   mongodb+srv://user:password@cluster0.xxxxx.mongodb.net/currency_bot?retryWrites=true&w=majority
   ```

### 2. Загрузите проект в GitHub
Убедитесь, что файл `.env` **не** попал в репозиторий (он добавлен в `.gitignore`).

### 3. Задеплойте на Render
1. Зайдите на https://render.com/ → **New +** → **Blueprint** (или **Web Service**).
2. Подключите ваш GitHub-репозиторий (Render автоматически подхватит файл `render.yaml`).
3. Добавьте переменные окружения (**Environment Variables**):
   - `BOT_TOKEN` — ваш токен от `@BotFather`
   - `MONGO_URI` — строка подключения из MongoDB Atlas
   - `TZ` — `Asia/Tashkent`
   - `RATE_CHECK_CRON` — `*/30 * * * *`
4. Нажмите **Deploy**.

Render автоматически подставит `PORT` и `RENDER_EXTERNAL_URL`, бот сам переключится в режим **Webhook** (`/telegram-webhook`) и откроет `/health`.

---

## 💻 Локальный запуск (Windows)

1. Установите **Node.js (18+)** и убедитесь, что доступен MongoDB (локальный сервер `mongodb://127.0.0.1:27017/currency_bot` или MongoDB Atlas).
2. Проверьте файл `.env` в корне проекта:
   ```env
   BOT_TOKEN=your_bot_token
   MONGO_URI=mongodb://127.0.0.1:27017/currency_bot
   PORT=3000
   RATE_CHECK_CRON=*/30 * * * *
   TZ=Asia/Tashkent
   ```
   *(Локально оставьте `WEBHOOK_DOMAIN` пустым — бот запустится в режиме Long Polling.)*
3. Установите зависимости:
   ```powershell
   npm.cmd install
   ```
4. Запустите бота:
   ```powershell
   # Режим разработки (nodemon)
   npm.cmd run dev

   # Обычный запуск
   npm.cmd start
   ```
5. Проверьте статус: http://localhost:3000/health

---

## 🧩 Стикеры

Чтобы добавить реальные стикеры, отправьте боту в Telegram любой стикер — он ответит точным `file_id`. Вставьте его в `.env` (или в Environment Variables на Render):
```env
STICKER_WELCOME=...
STICKER_SUCCESS=...
STICKER_GROWTH=...
STICKER_DECLINE=...
STICKER_CONVERTER=...
STICKER_ALERT=...
STICKER_ERROR=...
```
Если стикер не задан, бот работает без него и не выдаёт ошибок.
