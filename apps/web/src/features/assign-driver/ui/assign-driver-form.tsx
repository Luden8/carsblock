"use client";

import type { Named } from "@carsblock/contracts";
import { Alert, Button, SelectField } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { ApiErrorCode } from "@/shared/config";

export type AssignState = { errorCode?: ApiErrorCode };

type Props = {
  drivers: Named[];
  current?: string;
  action: (state: AssignState, data: FormData) => Promise<AssignState>;
};

export function AssignDriverForm({ drivers, current, action }: Props) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(action, {});
  if (drivers.length === 0) return <p className="text-sm text-muted">{t("assign.noDrivers")}</p>;

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <SelectField
          label={t("fields.driver")}
          name="driverId"
          key={current}
          defaultValue={current ?? ""}
          required
          className="sm:w-72"
        >
          <option value="" disabled>
            {t("assign.choose")}
          </option>
          {drivers.map((driver) => (
            <option key={driver.id} value={driver.id}>
              {driver.name}
            </option>
          ))}
        </SelectField>
        <Button type="submit" variant={current ? "secondary" : "primary"} disabled={pending}>
          {current ? t("assign.change") : t("assign.submit")}
        </Button>
      </div>
    </form>
  );
}
