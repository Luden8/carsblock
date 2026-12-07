import type { OrderStatus } from "@carsblock/contracts";
import { cn } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { routeProgress } from "../model/status";

export function OrderProgress({ status }: { status: OrderStatus }) {
  const t = useTranslations();
  const steps = routeProgress(status);
  if (steps.length === 0) return <p className="text-sm text-muted">{t("details.cancelled")}</p>;

  return (
    <ol aria-label={t("details.stages")} className="flex flex-col gap-3 sm:flex-row sm:gap-2">
      {steps.map((step, index) => (
        <li
          key={step.status}
          aria-current={step.state === "current" ? "step" : undefined}
          className={cn(
            "flex items-center gap-3 sm:flex-1 sm:flex-col sm:items-start sm:gap-2 sm:border-t-4 sm:pt-3",
            step.state === "todo" ? "sm:border-border" : "sm:border-primary",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
              step.state === "done" && "border-primary bg-primary text-on-primary",
              step.state === "current" && "border-2 border-primary text-primary",
              step.state === "todo" && "border-border-strong text-muted",
            )}
          >
            {step.state === "done" ? "✓" : index + 1}
          </span>
          <span className={cn("text-sm", step.state === "todo" ? "text-muted" : "font-semibold")}>
            {t(`status.${step.status}`)}
          </span>
        </li>
      ))}
    </ol>
  );
}
