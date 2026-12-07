# CarsBlock

B2B CRM для авто-логистики. Сейчас это каркас с одним сквозным модулем «Заявки на перевозку».

> **Авторизации ещё нет. Не выкладывайте это в интернет.**
> API доверяет заголовку `X-Tenant-ID` только при `APP_ENV=development` и отклоняет всё остальное.
> У web своей защиты нет.

## Запуск

Нужны Node 24, pnpm 10, Go 1.27, для базы — Docker.

```sh
pnpm install
pnpm dev          # web http://127.0.0.1:3200, API http://127.0.0.1:8180
pnpm storybook    # дизайн-система http://127.0.0.1:6007
```

Без `DATABASE_URL` данные хранятся в памяти. С базой:

```sh
docker compose up -d --wait
DATABASE_URL='postgres://carsblock:carsblock-local@127.0.0.1:55432/carsblock?sslmode=disable' pnpm dev
```

## Структура

| Папка | Что внутри |
|---|---|
| `apps/web` | Next.js, FSD: `app/` — маршруты, `src/` — слои |
| `apps/api` | Go, чистая архитектура: `domain` ← `usecase` ← `adapter` |
| `packages/ui` | Дизайн-система: токены и компоненты |
| `packages/contracts` | `openapi.yaml` и типы из него (`pnpm generate`) |
| `e2e` | BDD-сценарии на Gherkin, Playwright, телефон и десктоп |

## Языки

Русский, киргизский, английский. Выбор хранится в cookie, без него берётся язык браузера.
Тексты — `apps/web/src/shared/i18n/messages`. Киргизский перевод ещё не проверен носителем.

## Подсказки городов

`GET /api/v1/places` ищет по встроенному справочнику: около 35 000 городов, порты и пограничные переходы.
Улиц и адресов в нём нет. Пересборка — `apps/api/tools/geonames/build.py`.

Данные: [GeoNames](https://www.geonames.org), лицензия [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Проверки

| Команда | Что проверяет |
|---|---|
| `pnpm test` | Go и unit-тесты web |
| `pnpm test:stories` | Все истории в браузере, включая доступность |
| `pnpm e2e` | Сценарии на настоящих web и API |
| `pnpm lint` | ESLint, `go vet`, `gofmt`, слои FSD |
| `pnpm check` | Всё вместе |

Тест репозитория Postgres выполняется, только если задан `TEST_DATABASE_URL`.
Браузер для тестов ставится один раз: `pnpm --filter @carsblock/web exec playwright install chromium`.
