# Серверная отправка заявок в Telegram

Клиентский чат-бот не создаётся. Посетитель заполняет бриф на сайте, а Cloudflare Worker отправляет уведомление в личный Telegram владельца.

## 1. Создать технического отправителя Telegram

Telegram Bot API требует токен отправителя. Это не чат-бот для клиентов: посетители не переходят к нему и не общаются с ним.

1. В Telegram откройте `@BotFather`.
2. Выполните `/newbot`, задайте имя и username.
3. Скопируйте токен. Не вставляйте его в `config.js`, HTML или GitHub.
4. Откройте созданного отправителя и нажмите Start, чтобы разрешить ему писать вам.
5. Получите свой Telegram chat ID (например, через `getUpdates` после отправки тестового сообщения техническому отправителю).

## 2. Развернуть Worker

Установите Wrangler и войдите в Cloudflare:

```bash
npm install -g wrangler
wrangler login
```

Перейдите в папку `cloudflare-worker`, откройте `wrangler.toml` и замените `https://YOUR-SITE-DOMAIN` на точный origin сайта, например `https://example.com` (без `/` в конце).

Добавьте секреты:

```bash
wrangler secret put TELEGRAM_BOT_TOKEN
wrangler secret put TELEGRAM_CHAT_ID
```

Вставьте значения в интерактивные запросы Wrangler. Затем выполните:

```bash
wrangler deploy
```

После публикации Wrangler покажет URL Worker. Адрес обработчика будет выглядеть так:

`https://nikita-leads.<ваш-субдомен>.workers.dev/lead`

## 3. Подключить сайт

В корневом `config.js` задайте `leadEndpoint`:

```js
leadEndpoint: "https://nikita-leads.<ваш-субдомен>.workers.dev/lead"
```

Загрузите обновлённые файлы сайта в GitHub Pages.

## Важно

- Токен хранится только в Cloudflare Worker Secrets.
- На сайте нет Telegram-токена и нет клиентского чата с ботом.
- Без токена Telegram Bot API автоматические уведомления именно в Telegram невозможны. Если не хотите использовать даже технического отправителя, потребуется другой канал, например email.
- До настройки Worker форма покажет, что приём заявок ещё не подключён; она не будет делать вид, что заявка отправлена.
- Worker отправляет уведомления в Telegram, но не хранит базу заявок и не рассылает автоматическое подтверждение клиенту.
