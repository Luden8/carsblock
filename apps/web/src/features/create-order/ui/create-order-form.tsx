"use client";

import { Alert, Button, buttonStyles, Card, ComboboxField, SelectField, TextField } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useActionState } from "react";
import { searchPlaces } from "@/entities/place";
import { routes } from "@/shared/config";
import { currencies, type OrderField } from "../model/parse-order-form";
import type { CreateOrderState } from "../model/state";

type Props = {
  action: (state: CreateOrderState, data: FormData) => Promise<CreateOrderState>;
  initialState?: CreateOrderState;
  loadPlaces?: typeof searchPlaces;
};

export function CreateOrderForm({ action, initialState = {}, loadPlaces = searchPlaces }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const t = useTranslations();
  const errorText = (name: OrderField) => {
    const code = state.fields?.[name];
    if (!code) return undefined;
    if (code === "too_long") return t("errors.tooLong");
    if (code === "invalid" && (name === "origin" || name === "destination")) return t("errors.placeInvalid");
    return t(`errors.field.${name}`);
  };
  const field = (name: OrderField) => ({
    name,
    error: errorText(name),
    defaultValue: state.values?.[name],
  });

  const placeField = (name: "origin" | "destination") => ({
    ...field(name),
    idName: `${name}PlaceId`,
    defaultId: state.values?.[`${name}PlaceId`],
    loadOptions: loadPlaces,
    statusText: { count: (count: number) => t("combobox.count", { count }), empty: t("combobox.empty") },
  });

  return (
    <Card className="max-w-2xl">
      <form action={formAction} noValidate className="grid gap-4 sm:grid-cols-2">
        {state.errorCode ? (
          <div className="sm:col-span-2">
            <Alert>{t(`errors.api.${state.errorCode}`)}</Alert>
          </div>
        ) : null}
        <TextField label={t("fields.client")} {...field("clientName")} className="sm:col-span-2" autoComplete="organization" />
        <TextField label={t("fields.vehicle")} {...field("vehicle")} placeholder="Toyota Camry 2022" />
        <TextField label={t("fields.vin")} {...field("vin")} hint={t("fields.optional")} autoCapitalize="characters" />
        <ComboboxField label={t("fields.origin")} {...placeField("origin")} />
        <ComboboxField label={t("fields.destination")} {...placeField("destination")} />
        <TextField label={t("fields.price")} {...field("amount")} inputMode="decimal" />
        <SelectField
          label={t("fields.currency")}
          {...field("currency")}
          // React сбрасывает select после action, поэтому пересоздаём его с выбранным значением.
          key={state.values?.currency}
          defaultValue={state.values?.currency ?? "USD"}
        >
          {currencies.map((currency) => (
            <option key={currency}>{currency}</option>
          ))}
        </SelectField>
        <div className="flex flex-col gap-2 pt-2 sm:col-span-2 sm:flex-row">
          <Button type="submit" disabled={pending}>
            {pending ? t("form.saving") : t("form.submit")}
          </Button>
          <Link href={routes.orders} className={buttonStyles({ variant: "ghost" })}>
            {t("form.cancel")}
          </Link>
        </div>
      </form>
    </Card>
  );
}
