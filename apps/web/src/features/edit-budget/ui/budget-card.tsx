"use client";

import type { Budget } from "@carsblock/contracts";
import { Alert, Button, Card, MoneyField, SelectField, TextField, ToggleChip } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import { startTransition as animate, useId, useState, useTransition, type FormEvent } from "react";
import { budgetCurrencies, LineFields } from "@/entities/budget";
import { formatLocales, type Locale } from "@/shared/i18n";
import { toAmountInput } from "@/shared/lib";
import type { SaveBudgetState } from "../model/state";
import { BudgetSummary } from "./budget-summary";

type Props = {
  budget: Budget;
  action: (data: FormData) => Promise<SaveBudgetState>;
  initiallyEditing?: boolean;
};

export function BudgetCard({ budget, action, initiallyEditing = false }: Props) {
  const t = useTranslations();
  const titleId = useId();
  const [editing, setEditing] = useState(initiallyEditing);
  const [state, setState] = useState<SaveBudgetState>({});
  const [pending, startTransition] = useTransition();

  const open = (value: boolean) => {
    animate(() => {
      setState({});
      setEditing(value);
    });
  };
  // Не <form action>: React очистил бы поля и при ошибке.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await action(data);
      setState(result);
      // После await React уже не считает обновление переходом.
      if (result.saved) animate(() => setEditing(false));
    });
  };

  return (
    <section aria-labelledby={titleId}>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id={titleId} className="text-base font-semibold">
            {t("budget.title")}
          </h2>
          {editing ? null : (
            <Button variant="secondary" onClick={() => open(true)}>
              {t("budget.edit")}
            </Button>
          )}
        </div>
        {editing ? (
          <form onSubmit={submit} noValidate className="flex flex-col gap-5">
            {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
            <VehicleFields budget={budget} invalid={state.invalid} />
            <fieldset className="min-w-0">
              <legend className="mb-3 text-sm font-semibold">{t("budget.expenses")}</legend>
              <LineFields initial={budget.lines} invalid={state.invalid} />
            </fieldset>
            <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
              <Button type="submit" disabled={pending}>
                {pending ? t("form.saving") : t("budget.save")}
              </Button>
              <Button variant="ghost" onClick={() => open(false)}>
                {t("form.cancel")}
              </Button>
            </div>
          </form>
        ) : (
          <BudgetSummary budget={budget} />
        )}
      </Card>
    </section>
  );
}

function VehicleFields({ budget, invalid = [] }: { budget: Budget; invalid?: string[] }) {
  const t = useTranslations("budget");
  const locale = useLocale() as Locale;
  const { vehicle, dutyOverride, dutyByUs, forecast } = budget;
  const error = (name: string) => (invalid.includes(name) ? t("invalid") : undefined);
  const monthName = new Intl.DateTimeFormat(formatLocales[locale], { month: "long", timeZone: "UTC" });
  const money = (current: typeof dutyOverride) => ({
    defaultValue: current ? toAmountInput(current.amountMinor, locale) : undefined,
    defaultCurrency: current?.currency ?? forecast.price.currency,
    currencies: budgetCurrencies,
    currencyLabel: t("currency"),
  });

  return (
    <fieldset className="@container rounded-card bg-surface-2 p-4">
      {/* float: иначе браузер ставит legend поверх рамки блока. */}
      <legend className="float-start mb-3 w-full text-sm font-semibold">{t("vehicle")}</legend>
      <div className="clear-both grid grid-cols-2 items-start gap-3 @3xl:grid-cols-4">
        <MoneyField label={t("value")} name="value" currencyName="valueCurrency" {...money(vehicle.value)} error={error("value")} className="col-span-2 @3xl:col-span-1" />
        <TextField
          label={t("engine")}
          name="engineCc"
          defaultValue={vehicle.engineCc}
          error={error("engineCc")}
          inputMode="numeric"
          className="col-span-2 @3xl:col-span-1"
        />
        <TextField label={t("year")} name="year" defaultValue={vehicle.year} error={error("year")} inputMode="numeric" />
        <SelectField label={t("month")} name="month" defaultValue={vehicle.month ?? ""}>
          <option value="">{t("monthUnknown")}</option>
          {Array.from({ length: 12 }, (_, index) => (
            <option key={index} value={index + 1}>
              {monthName.format(Date.UTC(2000, index, 15))}
            </option>
          ))}
        </SelectField>
        <MoneyField
          label={t("dutyOverride")}
          name="duty"
          currencyName="dutyCurrency"
          {...money(dutyOverride)}
          placeholder={t("dutyOverridePlaceholder")}
          error={error("duty")}
          className="col-span-2 @3xl:col-span-1"
        />
        <div className="col-span-2 flex flex-wrap gap-2 @3xl:col-span-3 @3xl:self-end">
          <ToggleChip label={t("electric")} name="electric" defaultChecked={vehicle.electric} />
          <ToggleChip label={t("dutyByUs")} name="dutyByUs" defaultChecked={dutyByUs} />
        </div>
      </div>
    </fieldset>
  );
}
