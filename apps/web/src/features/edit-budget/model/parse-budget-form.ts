import type { BudgetCurrency, BudgetMoney, BudgetPlan } from "@carsblock/contracts";
import { budgetCurrencies, parseLines } from "@/entities/budget";
import type { Locale } from "@/shared/i18n";
import { toMinor } from "@/shared/lib";

export type ParsedBudget = { ok: true; plan: BudgetPlan } | { ok: false; invalid: string[] };

export function parseBudgetForm(data: FormData, locale: Locale): ParsedBudget {
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const invalid: string[] = [];

  const money = (name: string, currencyName: string): BudgetMoney | undefined => {
    if (!text(name)) return undefined;
    const amountMinor = toMinor(text(name), locale);
    const currency: BudgetCurrency = budgetCurrencies.find((item) => item === text(currencyName)) ?? "USD";
    if (amountMinor === null) invalid.push(name);
    return { amountMinor: amountMinor ?? 0, currency };
  };
  const whole = (name: string, min: number, max: number) => {
    if (!text(name)) return undefined;
    const value = Number(text(name));
    if (!Number.isInteger(value) || value < min || value > max) invalid.push(name);
    return value;
  };

  const value = money("value", "valueCurrency");
  const engineCc = whole("engineCc", 1, 20_000);
  const year = whole("year", 1950, 2100);
  const month = whole("month", 1, 12);
  const dutyOverride = money("duty", "dutyCurrency");
  const lines = parseLines(data, locale, invalid);
  if (invalid.length > 0) return { ok: false, invalid };

  return {
    ok: true,
    plan: {
      vehicle: {
        ...(value ? { value } : {}),
        ...(engineCc ? { engineCc } : {}),
        ...(year ? { year } : {}),
        ...(month ? { month } : {}),
        ...(data.get("electric") !== null ? { electric: true } : {}),
      },
      lines,
      ...(dutyOverride ? { dutyOverride } : {}),
      dutyByUs: data.get("dutyByUs") !== null,
    },
  };
}
