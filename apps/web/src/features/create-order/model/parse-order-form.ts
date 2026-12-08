import type { Currency, NewOrder } from "@carsblock/contracts";
import type { Locale } from "@/shared/i18n";
import { toMinor } from "@/shared/lib";

export const currencies: readonly Currency[] = ["USD", "KGS", "KZT", "RUB", "AED"];

export type OrderField = "clientName" | "vehicle" | "vin" | "origin" | "destination" | "amount" | "currency";
export type FieldErrorCode = "required" | "too_long" | "invalid";
/** Коды те же, что отдаёт API. Тексты подставляет форма. */
export type FieldErrors = Partial<Record<OrderField, FieldErrorCode>>;

export type ParseResult = { ok: true; order: NewOrder } | { ok: false; fields: FieldErrors };

const required = ["clientName", "vehicle", "origin", "destination"] as const;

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
