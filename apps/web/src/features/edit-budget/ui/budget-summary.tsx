import type { Budget } from "@carsblock/contracts";
import { Badge, cn } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import { RoutePath } from "@/entities/budget";
import { formatLocales, type Locale } from "@/shared/i18n";
import { formatMoney } from "@/shared/lib";

export function BudgetSummary({ budget }: { budget: Budget }) {
  const t = useTranslations("budget");
  const common = useTranslations("planner");
  const locale = useLocale() as Locale;
  const { forecast, lines, dutyByUs, saved } = budget;
  const money = (value: Budget["forecast"]["price"]) => formatMoney(value, locale);
  const { duty } = forecast;
  const days = lines.reduce((sum, line) => sum + (line.days ?? 0), 0);

  const explanation = () => {
    if (duty.status === "manual") return t("dutyManual");
    if (duty.status === "not_needed") return t("dutyNotNeeded");
    if (!duty.rule) return t("dutyUnavailable");
    const rate = new Intl.NumberFormat(formatLocales[locale]).format(duty.rule.centsPerCc / 100);
    if (duty.rule.age === "up_to_3") return t("dutyNew", { percent: duty.rule.percent ?? 0, rate });
    return t(duty.rule.age === "3_to_5" ? "dutyThreeToFive" : "dutyOverFive", { rate });
  };

  const totals = [
    { id: "price", value: money(forecast.price), tone: "bg-surface-2" },
    { id: "costs", value: money(forecast.costs), tone: "bg-surface-2" },
    {
      id: "margin",
      value: money(forecast.margin),
      tone: forecast.margin.amountMinor < 0 ? "bg-danger-bg text-danger-fg" : "bg-primary text-on-primary",
    },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-2 sm:grid-cols-3">
        {totals.map((total) => (
          <div key={total.id} role="group" aria-label={t(total.id)} className={cn("rounded-control px-4 py-3", total.tone)}>
            <p className="text-sm">{t(total.id)}</p>
            <p className="text-xl font-bold tabular-nums">{total.value}</p>
          </div>
        ))}
      </div>
      {forecast.clientExtra.amountMinor > 0 ? (
        <p className="text-sm">
          <span className="text-muted">{t("clientExtra")}: </span>
          <span className="font-semibold tabular-nums">{money(forecast.clientExtra)}</span>
        </p>
      ) : null}
      {days > 0 ? (
        <p className="text-sm">
          <span className="text-muted">{t("routeDays")}: </span>
          <span className="font-semibold">{common("daysValue", { days })}</span>
        </p>
      ) : null}
      <RoutePath lines={lines} />
      {!saved && lines.length > 0 ? <p className="text-sm text-muted">{t("fromTariff")}</p> : null}

      <ul aria-label={t("expenses")} className="flex flex-col divide-y divide-border">
        {lines.map((line, index) => (
          <Row
            key={index}
            title={line.title}
            note={t(`kinds.${line.kind}`)}
            amount={money(line.amount)}
            badge={line.byClient ? t("byClient") : undefined}
          />
        ))}
        <Row
          title={t("duty")}
          note={explanation()}
          amount={duty.amount ? money(duty.amount) : "—"}
          badge={duty.amount && !dutyByUs ? t("byClient") : undefined}
        />
      </ul>

      {forecast.warnings.length > 0 ? (
        <ul className="flex flex-col gap-1.5 rounded-control border border-border px-4 py-3 text-sm">
          {forecast.warnings.map((warning) => (
            <li key={warning}>{t(`warnings.${warning}`)}</li>
          ))}
        </ul>
      ) : null}
      <p className="text-sm text-muted">{t("disclaimer")}</p>
    </div>
  );
}

function Row({ title, note, amount, badge }: { title: string; note: string; amount: string; badge?: string }) {
  return (
    <li className="flex items-start justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="font-medium break-words">{title}</p>
        <p className="text-sm text-muted">{note}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <p className="font-semibold tabular-nums">{amount}</p>
        {badge ? <Badge tone="outline">{badge}</Badge> : null}
      </div>
    </li>
  );
}
