import { Button, buttonStyles, Card, EmptyState, PageHeader, SelectField, TextField } from "@carsblock/ui";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { budgetCurrencies, RouteOptions } from "@/entities/budget";
import { can, compareRoutes, requireSession } from "@/shared/api";
import { countryCodes, routes } from "@/shared/config";
import { formatLocales, type Locale } from "@/shared/i18n";
import { toMinor } from "@/shared/lib";

type Search = Promise<Record<string, string | string[] | undefined>>;

/** Параметры живут в адресе: расчёт можно переслать ссылкой, форма работает без JavaScript. */
export async function PlannerPage({ searchParams }: { searchParams: Search }) {
  const me = await requireSession("budget:manage");
  const [search, t, locale] = await Promise.all([searchParams, getTranslations(), getLocale() as Promise<Locale>]);
  const param = (name: string) => (typeof search[name] === "string" ? search[name] : undefined);

  const country = (value: string | undefined, fallback: string) => countryCodes.find((code) => code === value) ?? fallback;
  const from = country(param("from"), "AE");
  const to = country(param("to"), "KG");
  const currency = budgetCurrencies.find((item) => item === param("currency")) ?? "USD";
  const price = param("price")?.trim() ?? "";
  const amountMinor = price ? toMinor(price, locale) : null;

  const options = await compareRoutes({ from, to, currency, amountMinor: amountMinor ?? undefined });
  const countries = countryCodes
    .map((code) => ({ code, name: t(`countries.${code}`) }))
    .sort((a, b) => a.name.localeCompare(b.name, formatLocales[locale]));
  const select = (name: "from" | "to", label: string, value: string) => (
    <SelectField label={label} name={name} key={value} defaultValue={value}>
      {countries.map((item) => (
        <option key={item.code} value={item.code}>
          {item.name}
        </option>
      ))}
    </SelectField>
  );

  return (
    <>
      <PageHeader title={t("planner.title")} description={t("planner.description")} />
      <Card>
        <form action={routes.planner} className="grid grid-cols-2 items-start gap-3 lg:grid-cols-[1fr_1fr_1fr_8rem_auto]">
          {select("from", t("fields.origin"), from)}
          {select("to", t("fields.destination"), to)}
          <TextField
            label={t("budget.price")}
            name="price"
            key={price}
            defaultValue={price}
            error={price && amountMinor === null ? t("budget.invalid") : undefined}
            placeholder={t("fields.optional")}
            inputMode="decimal"
          />
          <SelectField label={t("fields.currency")} name="currency" key={currency} defaultValue={currency}>
            {budgetCurrencies.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </SelectField>
          <Button type="submit" className="col-span-2 lg:col-span-1 lg:mt-[1.625rem]">
            {t("planner.compare")}
          </Button>
        </form>
      </Card>
      {options.length > 0 ? (
        <RouteOptions options={options} hint={t("planner.hint")} />
      ) : (
        <EmptyState
          title={t("planner.emptyTitle")}
          description={t("planner.emptyDescription")}
          action={
            can(me, "members:manage") ? (
              <Link href={routes.tariffs} className={buttonStyles({ variant: "secondary" })}>
                {t("planner.toTariffs")}
              </Link>
            ) : null
          }
        />
      )}
    </>
  );
}
