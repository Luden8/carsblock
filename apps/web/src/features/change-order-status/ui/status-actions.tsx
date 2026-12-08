"use client";

import type { OrderStatus } from "@carsblock/contracts";
import { Alert, Button } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { ApiErrorCode } from "@/shared/config";

export type ChangeStatusState = { errorCode?: ApiErrorCode };

type Props = {
  allowed: OrderStatus[];
  action: (state: ChangeStatusState, data: FormData) => Promise<ChangeStatusState>;
};

export function StatusActions({ allowed, action }: Props) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(action, {});
  if (allowed.length === 0) return null;

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        {allowed.map((status) => (
          <Button
            key={status}
            type="submit"
            name="status"
            value={status}
            variant={status === "cancelled" ? "danger" : "primary"}
            disabled={pending}
          >
            {status === "new" ? null : t(`actions.${status}`)}
          </Button>
        ))}
      </div>
    </form>
  );
}
