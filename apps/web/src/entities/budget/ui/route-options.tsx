"use client";

import type { RouteOption } from "@carsblock/contracts";
import { Badge, Card, cn } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";
import type { Locale } from "@/shared/i18n";
import { formatMoney } from "@/shared/lib";
import { RoutePath } from "./route-path";

type Props = {
  options: RouteOption[];
  hint: string;
  /** Кнопка под вариантом. */
  action?: (option: RouteOption) => ReactNode;
};

/** Варианты маршрута рядом: что дешевле, что быстрее и сколько останется. */
export function RouteOptions({ options, hint, action }: Props) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const titleId = useId();
  const money = (value: RouteOption["costs"]) => formatMoney(value, locale);

  return (
    <section aria-labelledby={titleId} className="@container flex flex-col gap-3">
      <div>
        <h2 id={titleId} className="text-base font-semibold">
          {t("planner.options")}
        </h2>
        <p className="text-sm text-muted">{hint}</p>
      </div>
      <ul className="grid gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {options.map((option) => {
          const name = option.name || t("planner.unnamed");
          const facts = [
            { label: t("planner.costs"), value: money(option.costs) },
            { label: t("planner.days"), value: option.days > 0 ? t("planner.daysValue", { days: option.days }) : "—" },
            ...(option.margin ? [{ label: t("budget.margin"), value: money(option.margin) }] : []),
          ];
          return (
            <li key={option.name} aria-label={name} className="flex">
              <Card className={cn("flex w-full flex-col gap-3", option.selected && "ring-2 ring-accent")}>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="me-auto font-semibold">{name}</h3>
                  {option.selected ? <Badge tone="solid">{t("planner.selected")}</Badge> : null}
                  {option.cheapest ? <Badge tone="success">{t("planner.cheapest")}</Badge> : null}
                  {option.fastest ? <Badge tone="info">{t("planner.fastest")}</Badge> : null}
                </div>
                <RoutePath lines={option.lines} />
                <dl className="mt-auto flex flex-col gap-1 rounded-control bg-surface-2 px-3 py-2">
                  {facts.map((fact) => (
                    <div key={fact.label} className="flex items-baseline justify-between gap-3">
                      <dt className="text-sm text-muted">{fact.label}</dt>
                      <dd
                        className={cn(
                          "font-bold tabular-nums",
                          fact.label === t("budget.margin") && (option.margin?.amountMinor ?? 0) < 0 && "text-danger",
                        )}
                      >
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </dl>
                {option.clientExtra.amountMinor > 0 ? (
                  <p className="text-sm text-muted">
                    {t("budget.clientExtra")}: <span className="tabular-nums">{money(option.clientExtra)}</span>
                  </p>
                ) : null}
                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-accent">
                    {t("budget.expenses")}
                  </summary>
                  <div className="flex flex-col gap-1 text-sm">
                    {option.lines.map((line, index) => (
                      <p key={index} className="flex justify-between gap-3">
                        <span className="min-w-0 break-words">{line.title}</span>
                        <span className="shrink-0 tabular-nums">{money(line.amount)}</span>
                      </p>
                    ))}
                  </div>
                </details>
                {action?.(option)}
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
