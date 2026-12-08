"use client";

import type { Tariff } from "@carsblock/contracts";
import { Alert, Button, Card, cn } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import { startTransition, useId, useState, useTransition } from "react";
import { LineFields, RoutePath } from "@/entities/budget";
import type { Locale } from "@/shared/i18n";
import { formatMoney } from "@/shared/lib";
import type { SaveState } from "../model/state";
import { useSave } from "../model/use-save";

type Props = {
  tariff: Tariff;
  /** «ОАЭ → Кыргызстан · название», собирается на сервере. */
  title: string;
  save: (data: FormData) => Promise<SaveState>;
  remove: () => Promise<SaveState>;
};

export function TariffCard({ tariff, title, save, remove }: Props) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const titleId = useId();
  const [editing, setEditing] = useState(false);
  const [removing, startRemoving] = useTransition();
  const [removeState, setRemoveState] = useState<SaveState>({});
  const { state, pending, submit, reset } = useSave(save, () => startTransition(() => setEditing(false)));
  const errorCode = state.errorCode ?? removeState.errorCode;
  const days = tariff.lines.reduce((sum, line) => sum + (line.days ?? 0), 0);

  return (
    <section aria-labelledby={titleId} className={cn("flex", editing && "lg:col-span-2")}>
      <Card className="flex w-full flex-col gap-3">
        <h2 id={titleId} className="text-base font-semibold">
          {title}
        </h2>
        {errorCode ? <Alert>{t(`errors.api.${errorCode}`)}</Alert> : null}
        {editing ? (
          <form onSubmit={submit} noValidate className="flex flex-col gap-3">
            <input type="hidden" name="from" value={tariff.from} />
            <input type="hidden" name="to" value={tariff.to} />
            <input type="hidden" name="name" value={tariff.name} />
            <LineFields initial={tariff.lines} invalid={state.invalid} legs />
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button type="submit" disabled={pending || removing}>
                {t("tariffs.save")}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  startTransition(() => {
                    reset();
                    setEditing(false);
                  });
                }}
              >
                {t("form.cancel")}
              </Button>
              <Button
                variant="danger"
                disabled={pending || removing}
                className="sm:ms-auto"
                onClick={() => startRemoving(async () => setRemoveState(await remove()))}
              >
                {t("tariffs.delete")}
              </Button>
            </div>
          </form>
        ) : (
          <>
            {days > 0 ? <p className="text-sm text-muted">{t("planner.daysValue", { days })}</p> : null}
            <RoutePath lines={tariff.lines} />
            <ul className="flex flex-col divide-y divide-border">
              {tariff.lines.map((line, index) => (
                <li key={index} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 break-words">
                    {line.title}
                    {line.byClient ? <span className="text-muted"> · {t("budget.byClient")}</span> : null}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatMoney(line.amount, locale)}</span>
                </li>
              ))}
            </ul>
            <Button variant="secondary" className="mt-auto self-start" onClick={() => startTransition(() => setEditing(true))}>
              {t("tariffs.edit")}
            </Button>
          </>
        )}
      </Card>
    </section>
  );
}
