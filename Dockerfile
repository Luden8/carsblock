# Один контейнер: наружу смотрит только web, API слушает внутри.
# HTTPS даёт хостинг или обратный прокси: без него вход не заработает.
FROM golang:1.27-alpine AS api
WORKDIR /src
COPY apps/api/go.mod apps/api/go.sum ./
RUN go mod download
COPY apps/api ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api \
 && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/admin ./cmd/admin

FROM node:24-alpine AS web
WORKDIR /src
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile --filter @carsblock/web...
RUN NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1 pnpm --filter @carsblock/web build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
COPY --from=web /src/apps/web/.next/standalone ./
COPY --from=web /src/apps/web/.next/static ./apps/web/.next/static
COPY --from=api /out/api /out/admin ./bin/
COPY deploy/start.mjs ./
USER node
EXPOSE 3000
CMD ["node", "start.mjs"]
