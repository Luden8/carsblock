"use client";

import type { BudgetLine } from "@carsblock/contracts";
import { Button, cn, MoneyField, Plus, SelectField, TextField, ToggleChip, Trash2 } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { countryCodes } from "@/shared/config";
import { formatLocales, type Locale } from "@/shared/i18n";
import { toAmountInput } from "@/shared/lib";
import { budgetCurrencies, budgetKinds, transportModes } from "../model/lines";

type Props = {
  initial: BudgetLine[];
  /** Имена полей с ошибками, как их вернул parseLines. */
  invalid?: string[];
  /** Показывать участки пути (способ, страна, дни). Иначе они сохраняются как есть. */
  legs?: boolean;
};

/** Редактор статей расходов: неуправляемые поля, в состоянии только список строк. */
export function LineFields({ initial, invalid = [], legs = false }: Props) {
  const t = useTranslations("budget");
  const countryNames = useTranslations("countries");
  const locale = useLocale() as Locale;
  const countries = countryCodes
    .map((code) => ({ code, name: countryNames(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, formatLocales[locale]));
  const [rows, setRows] = useState(() => initial.map((line, index) => ({ key: String(index), line: line as BudgetLine | null })));
  const next = useRef(initial.length);

  // Раскладка зависит от ширины блока, а не экрана: тот же редактор стоит и в узкой карточке тарифа.
  const columns = "@3xl:grid-cols-[10rem_minmax(0,1fr)_14rem_11rem_2.75rem]";
  return (
    <div className="@container flex flex-col gap-2">
      {rows.length > 0 ? (
        <div aria-hidden className={cn("hidden gap-3 text-sm text-muted @3xl:grid", columns)}>
          <span>{t("kind")}</span>
          <span>{t("lineTitle")}</span>
          <span>{t("amount")}</span>
        </div>
      ) : null}
      <div className={cn("flex flex-col divide-y divide-border", legs ? "" : "@3xl:gap-2 @3xl:divide-y-0")}>
        {rows.map(({ key, line }, index) => {
          const name = (field: string) => `line.${key}.${field}`;
          const error = (field: string) => (invalid.includes(name(field)) ? t("invalid") : undefined);
          return (
            <fieldset key={key} className={cn("min-w-0 py-3 first:pt-0", !legs && "@3xl:py-0")}>
              <legend className="sr-only">{t("line", { number: index + 1 })}</legend>
              <input type="hidden" name="lineKey" value={key} />
              <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 @md:grid-cols-[10rem_minmax(0,1fr)]", columns)}>
                <SelectField
                  label={t("kind")}
                  labelClassName="@3xl:sr-only"
                  name={name("kind")}
                  defaultValue={line?.kind ?? "freight"}
                  className="col-span-2 @md:col-span-1 @3xl:gap-0"
                >
                  {budgetKinds.map((kind) => (
                    <option key={kind} value={kind}>
                      {t(`kinds.${kind}`)}
                    </option>
                  ))}
                </SelectField>
                <TextField
                  label={t("lineTitle")}
                  labelClassName="@3xl:sr-only"
                  name={name("title")}
                  defaultValue={line?.title}
                  error={error("title")}
                  maxLength={120}
                  className="col-span-2 @md:col-span-1 @3xl:gap-0"
                />
                <MoneyField
                  label={t("amount")}
                  labelClassName="@3xl:sr-only"
                  name={name("amount")}
                  defaultValue={line?.amount.amountMinor ? toAmountInput(line.amount.amountMinor, locale) : undefined}
                  error={error("amount") ?? error("currency")}
                  currencies={budgetCurrencies}
                  currencyName={name("currency")}
                  currencyLabel={t("currency")}
                  defaultCurrency={line?.amount.currency ?? "USD"}
                  className="col-span-2 @3xl:col-span-1 @3xl:gap-0"
                />
                <ToggleChip
                  label={t("byClient")}
                  name={name("byClient")}
                  defaultChecked={line?.byClient}
                  className="self-center @3xl:self-start"
                />
                <Button
                  variant="ghost"
                  aria-label={t("removeLine", { number: index + 1 })}
                  className="size-11 justify-self-end px-0"
                  onClick={() => setRows((current) => current.filter((row) => row.key !== key))}
                >
                  <Trash2 aria-hidden className="size-4" />
                </Button>
              </div>
              {legs ? (
                <div className={cn("mt-3 grid grid-cols-[minmax(0,1fr)_7rem] items-start gap-3 @md:grid-cols-[10rem_minmax(0,1fr)_7rem]", columns)}>
                  <SelectField
                    label={t("mode")}
                    labelClassName="sr-only"
                    name={name("mode")}
                    defaultValue={line?.mode ?? ""}
                    className="col-span-2 gap-0 @md:col-span-1"
                  >
                    <option value="">{t("notLeg")}</option>
                    {transportModes.map((mode) => (
                      <option key={mode} value={mode}>
                        {t(`modes.${mode}`)}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    label={t("country")}
                    labelClassName="sr-only"
                    name={name("country")}
                    defaultValue={line?.country ?? ""}
                    className="gap-0"
                  >
                    <option value="">{t("country")}</option>
                    {countries.map((country) => (
                      <option key={country.code} value={country.code}>
                        {country.name}
                      </option>
                    ))}
                  </SelectField>
                  <TextField
                    label={t("daysLabel")}
                    labelClassName="sr-only"
                    placeholder={t("daysLabel")}
                    name={name("days")}
                    defaultValue={line?.days || undefined}
                    error={error("days")}
                    inputMode="numeric"
                    trailing={
                      <span aria-hidden className="pe-3 text-sm text-muted">
                        {t("daysUnit")}
                      </span>
                    }
                    className="gap-0"
                  />
                </div>
              ) : (
                <>
                  <input type="hidden" name={name("mode")} value={line?.mode ?? ""} />
                  <input type="hidden" name={name("country")} value={line?.country ?? ""} />
                  <input type="hidden" name={name("days")} value={line?.days ?? ""} />
                </>
              )}
            </fieldset>
          );
        })}
      </div>
      <Button
        variant="ghost"
        className="self-start px-3 text-accent hover:text-accent"
        onClick={() => setRows((current) => [...current, { key: String(next.current++), line: null }])}
      >
        <Plus aria-hidden className="size-4" />
        {t("addLine")}
      </Button>
    </div>
  );
}
