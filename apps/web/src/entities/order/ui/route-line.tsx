import type { OrderStatus } from "@carsblock/contracts";
import { cn } from "@carsblock/ui";
import { routeProgress } from "../model/status";

/**
 * Откуда и куда, под ними этапы перевозки. Это этап заявки, а не положение машины.
 * Для скринридера этап не повторяется: статус всегда написан рядом.
 */
export function RouteLine({ from, to, status, className }: { from: string; to: string; status: OrderStatus; className?: string }) {
  const steps = routeProgress(status);
  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex justify-between gap-3">
        <span className="min-w-0 break-words">{from}</span>
        <span className="sr-only"> — </span>
        <span className="min-w-0 text-end break-words">{to}</span>
      </div>
      <div aria-hidden className="mt-1.5 grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={cn("h-1 rounded-full", steps[index] && steps[index].state !== "todo" ? "bg-accent" : "bg-surface-2")}
          />
        ))}
      </div>
    </div>
  );
}
