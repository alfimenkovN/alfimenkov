# Telegram-заявки для сайта Nikita Alfimenkov

Форма сайта отправляет бриф в Cloudflare Worker, а Worker пересылает его в личный Telegram владельца через технического отправителя Telegram. Клиентам не нужно открывать бота.

## Уже настроено в проекте

- `config.js` указывает на `https://nikita-leads.werkins22.workers.dev/lead`.
- `cloudflare-worker/worker.js` принимает полный бриф, включая необязательный телефон, цель, стиль, функции, бюджет, срок и комментарий.
- `ALLOWED_ORIGIN` ограничивается origin GitHub Pages: `https://alfimenkovn.github.io`. Путь `/alfimenkov/` в CORS не указывается.

## Cloudflare Dashboard

1. Открой Worker `nikita-leads` → Edit code.
2. Замени содержимое основного файла Worker на `cloudflare-worker/worker.js` из этого проекта и нажми Deploy.
3. В Settings → Variables and Secrets проверь Production bindings:
   - `TELEGRAM_BOT_TOKEN` — Secret с токеном от BotFather.
   - `TELEGRAM_CHAT_ID` — Secret со значением `7202891454`.
   - `ALLOWED_ORIGIN` — Text/Variable со значением `https://alfimenkovn.github.io` (замени прежнее `*`).
4. Если менял переменные после Deploy, выполни Save and deploy.
5. Проверка Worker: открой `https://nikita-leads.werkins22.workers.dev/`. Должен вернуться JSON со статусом `online`.

## Публикация сайта

Загрузи содержимое архива в корень репозитория `alfimenkovn/alfimenkov` (не сам ZIP). В `config.js` уже установлен endpoint с `/lead`.

## Проверка заявки

После публикации открой сайт, заполни бриф до последнего шага и отправь тестовую заявку. В личный Telegram должен прийти полный бриф с номером заявки. Телефон необязателен.

Если браузер показывает ошибку CORS, проверь, что `ALLOWED_ORIGIN` в Production точно равен `https://alfimenkovn.github.io`, без завершающего слэша и без `/alfimenkov/`.

## Безопасность

- Никогда не помещай `TELEGRAM_BOT_TOKEN` в `config.js`, HTML, JavaScript сайта или GitHub.
- Не публикуй токен в переписке и на скриншотах.
- В Worker токен должен храниться только как Secret.
- Не включай Previews bindings без необходимости.
