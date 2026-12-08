import type { Locale } from "@/shared/i18n";

/** Сумма из поля ввода в копейках; null, если это не положительное число. */
export function toMinor(input: string, locale: Locale): number | null {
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

/** Обратно: как показать сохранённую сумму в поле ввода. */
export function toAmountInput(minor: number, locale: Locale) {
  const text = String(minor / 100);
  return locale === "en" ? text : text.replace(".", ",");
}
