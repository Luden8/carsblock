"use client";

import { Alert, Button, Card, SelectField, TextField } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { LineFields } from "@/entities/budget";
import type { SaveState } from "../model/state";
import { useSave } from "../model/use-save";

export type Country = { code: string; name: string };

type Props = {
  countries: Country[];
  action: (data: FormData) => Promise<SaveState>;
};

const empty = [{ kind: "freight", title: "", amount: { amountMinor: 0, currency: "USD" }, byClient: false } as const];

export function NewTariffForm({ countries, action }: Props) {
  const t = useTranslations();
  const titleId = useId();
  // Новый ключ очищает форму после сохранения.
  const [version, setVersion] = useState(0);
  const { state, pending, submit } = useSave(action, (form) => {
    form.reset();
    setVersion((current) => current + 1);
  });
  const country = (name: "from" | "to", label: string) => (
    <SelectField label={label} name={name} defaultValue="" error={state.invalid?.includes(name) ? t("budget.invalid") : undefined}>
      <option value="" disabled>
        {t("tariffs.choose")}
      </option>
      {countries.map((item) => (
        <option key={item.code} value={item.code}>
          {item.name}
        </option>
      ))}
    </SelectField>
  );

  return (
    <form onSubmit={submit} noValidate aria-labelledby={titleId}>
      <Card className="flex flex-col gap-4">
        <div>
          <h2 id={titleId} className="text-base font-semibold">
            {t("tariffs.new")}
          </h2>
          <p className="text-sm text-muted">{t("tariffs.newHint")}</p>
        </div>
        {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {country("from", t("fields.origin"))}
          {country("to", t("fields.destination"))}
        </div>
        <TextField
          key={`name-${version}`}
          label={t("tariffs.name")}
          name="name"
          placeholder={t("tariffs.namePlaceholder")}
          maxLength={80}
        />
        <LineFields key={version} initial={[...empty]} invalid={state.invalid} legs />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>
            {t("tariffs.save")}
          </Button>
          <p role="status" className="text-sm text-muted">
            {state.saved && !pending ? t("tariffs.saved") : ""}
          </p>
        </div>
      </Card>
    </form>
  );
}
