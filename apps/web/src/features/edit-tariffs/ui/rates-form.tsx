"use client";

import type { Rates } from "@carsblock/contracts";
import { Alert, Button, Card, TextField } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";
import type { Locale } from "@/shared/i18n";
import type { SaveState } from "../model/state";
import { useSave } from "../model/use-save";

type Props = {
  rates: Rates;
  defaults: boolean;
  action: (data: FormData) => Promise<SaveState>;
};

const foreign = ["USD", "EUR", "KZT", "RUB", "AED"] as const;

export function RatesForm({ rates, defaults, action }: Props) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const titleId = useId();
  const { state, pending, submit } = useSave(action);
  const input = (rate: number) => (locale === "en" ? String(rate) : String(rate).replace(".", ","));

  return (
    <form onSubmit={submit} noValidate aria-labelledby={titleId}>
      <Card className="flex flex-col gap-4">
        <div>
          <h2 id={titleId} className="text-base font-semibold">
            {t("tariffs.ratesTitle")}
          </h2>
          {defaults ? <p className="text-sm text-muted">{t("tariffs.ratesDefault")}</p> : null}
        </div>
        {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {foreign.map((currency) => (
            <TextField
              key={currency}
              label={currency}
              name={currency}
              defaultValue={input(rates[currency])}
              error={state.invalid?.includes(currency) ? t("budget.invalid") : undefined}
              inputMode="decimal"
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="secondary" disabled={pending}>
            {t("tariffs.saveRates")}
          </Button>
          <p role="status" className="text-sm text-muted">
            {state.saved && !pending ? t("tariffs.saved") : ""}
          </p>
        </div>
      </Card>
    </form>
  );
}
