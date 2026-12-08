import type { Currency, NewOrder } from "@carsblock/contracts";
import type { Locale } from "@/shared/i18n";

export const currencies: readonly Currency[] = ["USD", "KGS", "KZT", "RUB", "AED"];

export type OrderField = "clientName" | "vehicle" | "vin" | "origin" | "destination" | "amount" | "currency";
export type FieldErrorCode = "required" | "too_long" | "invalid";
/** Коды те же, что отдаёт API. Тексты подставляет форма. */
export type FieldErrors = Partial<Record<OrderField, FieldErrorCode>>;

export type ParseResult = { ok: true; order: NewOrder } | { ok: false; fields: FieldErrors };

const required = ["clientName", "vehicle", "origin", "destination"] as const;

function toMinor(input: string, locale: Locale): number | null {
  const compact = input.replace(/\s/g, "");
  // По-английски запятая разделяет тысячи, по-русски и по-киргизски — копейки.
  const normalized =
    locale === "en"
      ? /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(compact)
        ? compact.replaceAll(",", "")
        : compact
      : compact.replace(",", ".");
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(normalized)) return null;
  const minor = Math.round(Number(normalized) * 100);
  return minor > 0 ? minor : null;
}

export function parseOrderForm(data: FormData, locale: Locale = "ru"): ParseResult {
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const fields: FieldErrors = {};

  for (const name of required) {
    if (!text(name)) fields[name] = "required";
  }
  const amountMinor = toMinor(text("amount"), locale);
  if (amountMinor === null) fields.amount = "invalid";
  const currency = currencies.find((item) => item === text("currency"));
  if (!currency) fields.currency = "invalid";

  if (amountMinor === null || !currency || Object.keys(fields).length > 0) return { ok: false, fields };

  const vin = text("vin").toUpperCase();
  const originPlaceId = text("originPlaceId");
  const destinationPlaceId = text("destinationPlaceId");
  return {
    ok: true,
    order: {
      clientName: text("clientName"),
      vehicle: text("vehicle"),
      ...(vin ? { vin } : {}),
      origin: text("origin"),
      destination: text("destination"),
      ...(originPlaceId ? { originPlaceId } : {}),
      ...(destinationPlaceId ? { destinationPlaceId } : {}),
      price: { amountMinor, currency },
    },
  };
}
