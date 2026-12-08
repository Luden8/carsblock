import { formatLocales, type Locale } from "@/shared/i18n";

export function formatMoney({ amountMinor, currency }: { amountMinor: number; currency: string }, locale: Locale) {
  return new Intl.NumberFormat(formatLocales[locale], {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: amountMinor % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export function formatDate(iso: string, locale: Locale) {
  return new Intl.DateTimeFormat(formatLocales[locale], { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(iso),
  );
}
