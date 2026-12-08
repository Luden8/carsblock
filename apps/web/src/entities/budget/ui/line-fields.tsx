"use client";

import type { BudgetLine } from "@carsblock/contracts";
import { Button, cn, MoneyField, Plus, SelectField, TextField, ToggleChip, Trash2 } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { Locale } from "@/shared/i18n";
import { toAmountInput } from "@/shared/lib";
import { budgetCurrencies, budgetKinds } from "../model/lines";

type Props = {
  initial: BudgetLine[];
  /** Имена полей с ошибками, как их вернул parseLines. */
  invalid?: string[];
};

/** Редактор статей расходов: неуправляемые поля, в состоянии только список строк. */
export function LineFields({ initial, invalid = [] }: Props) {
  const t = useTranslations("budget");
  const locale = useLocale() as Locale;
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
      <div className="flex flex-col divide-y divide-border @3xl:gap-2 @3xl:divide-y-0">
        {rows.map(({ key, line }, index) => {
          const name = (field: string) => `line.${key}.${field}`;
          const error = (field: string) => (invalid.includes(name(field)) ? t("invalid") : undefined);
          return (
            <fieldset key={key} className="min-w-0 py-3 first:pt-0 @3xl:py-0">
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
