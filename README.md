# CarsBlock

B2B CRM для авто-логистики: заявки на перевозку, вход и роли.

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

## Вход и роли

Без `DATABASE_URL` создаются демо-данные. Пароль у всех `demo-password`:

| Логин | Кто |
|---|---|
| `owner@demo.test` | Владелец |
| `logist@demo.test` | Логист |
| `+996555000001` | Водитель |
| `+996555000002` | Водитель |
| `other@demo.test` | Владелец другой компании |

С базой демо-данных нет. Первую компанию подключает администратор платформы из консоли,
команда печатает одноразовую ссылку для владельца:

```sh
cd apps/api
export DATABASE_URL='postgres://carsblock:carsblock-local@127.0.0.1:55432/carsblock?sslmode=disable'
go run ./cmd/admin create-company -name "Компания" -owner "Имя" -login owner@example.com
go run ./cmd/admin reset-password -login owner@example.com   # владелец забыл пароль
go run ./cmd/admin list-companies                            # а также disable-company и enable-company
```

Адрес сайта в ссылке берётся из `WEB_URL`. Сотрудников владелец приглашает сам в разделе «Команда».

| Право | Владелец | Логист | Водитель |
|---|---|---|---|
| Заявки компании | все | все | только свои |
| Создать и отменить заявку, видеть цену, назначить водителя | да | да | нет |
| «В пути», «Доставлена» | да | да | по своим |
| Сотрудники | да | нет | нет |

Права проверяет API, интерфейс только прячет лишнее.

Что ещё не сделано и важно до боевого запуска:

- нужен HTTPS: в боевой сборке cookie входа помечена `Secure`;
- лимит попыток входа (5 за 15 минут на логин) живёт в памяти одного процесса,
  и им можно временно закрыть вход чужому известному логину;
- сменить свой пароль из интерфейса нельзя, только по новой ссылке;
- один логин принадлежит одной компании;
- панели администратора платформы нет, только консоль.

## Демо и контейнер

`Dockerfile` собирает web и API в один контейнер, наружу смотрит только web.

```sh
docker build -t carsblock .
docker run --rm -p 3000:3000 -e DEMO=true carsblock   # http://127.0.0.1:3000
```

`DEMO=true` создаёт демо-компанию, показывает на входе кнопки ролей и хранит всё в памяти:
после перезапуска данные возвращаются к исходным. С `DATABASE_URL` этот режим не запускается.
Любой посетитель демо может всё менять, настоящие данные туда не вносите.

Без `DEMO` нужны `DATABASE_URL` и HTTPS перед контейнером.
`render.yaml` описывает демо для [Render](https://render.com/deploy?repo=https://github.com/Luden8/carsblock).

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
