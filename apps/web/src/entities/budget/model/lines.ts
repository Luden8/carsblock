import type { BudgetCurrency, BudgetKind, BudgetLine } from "@carsblock/contracts";
import type { Locale } from "@/shared/i18n";
import { toMinor } from "@/shared/lib";

export const budgetKinds: readonly BudgetKind[] = ["freight", "transit", "border", "customs", "other"];
export const budgetCurrencies: readonly BudgetCurrency[] = ["USD", "KGS", "EUR", "KZT", "RUB", "AED"];

/**
 * Статьи из формы: у каждой строки скрытое поле lineKey и поля line.<ключ>.*.
 * Имена полей с ошибками складываются в invalid.
 */
export function parseLines(data: FormData, locale: Locale, invalid: string[]): BudgetLine[] {
  return data.getAll("lineKey").map((key) => {
    const name = (field: string) => `line.${String(key)}.${field}`;
    const text = (field: string) => String(data.get(name(field)) ?? "").trim();
    const title = text("title");
    const amountMinor = toMinor(text("amount"), locale);
    const currency = budgetCurrencies.find((item) => item === text("currency"));
    const kind = budgetKinds.find((item) => item === text("kind")) ?? "other";
    if (!title || title.length > 120) invalid.push(name("title"));
    if (amountMinor === null) invalid.push(name("amount"));
    if (!currency) invalid.push(name("currency"));
    return {
      kind,
      title,
      amount: { amountMinor: amountMinor ?? 0, currency: currency ?? "USD" },
      byClient: data.get(name("byClient")) !== null,
    };
  });
}
