"use client";

import type { RouteOption } from "@carsblock/contracts";
import { Alert, Button } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { RouteOptions } from "@/entities/budget";
import type { SaveBudgetState } from "../model/state";

type Props = { options: RouteOption[]; apply: (name: string) => Promise<SaveBudgetState> };

export function RouteChoice({ options, apply }: Props) {
  const t = useTranslations();
  const [state, setState] = useState<SaveBudgetState>({});
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3">
      {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
      <RouteOptions
        options={options}
        hint={t("planner.applyHint")}
        action={(option) =>
          option.selected ? null : (
            <Button variant="secondary" disabled={pending} onClick={() => startTransition(async () => setState(await apply(option.name)))}>
              {t("planner.apply")}
            </Button>
          )
        }
      />
    </div>
  );
}
