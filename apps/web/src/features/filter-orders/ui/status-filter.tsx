import type { OrderStatus } from "@carsblock/contracts";
import { cn } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { orderStatuses } from "@/entities/order";
import { routes } from "@/shared/config";

type Props = { active?: OrderStatus; counts: Record<OrderStatus, number>; total: number };

export function StatusFilter({ active, counts, total }: Props) {
  const t = useTranslations();
  const items = [
    { status: undefined, label: t("filter.all"), count: total },
    ...orderStatuses.map((status) => ({ status, label: t(`status.${status}`), count: counts[status] })),
  ];
  return (
    <nav aria-label={t("filter.label")} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2 py-1">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              href={item.status ? `${routes.orders}?status=${item.status}` : routes.orders}
              aria-current={item.status === active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap",
                item.status === active
                  ? "border-primary bg-primary text-on-primary"
                  : "border-border bg-surface hover:border-border-strong",
              )}
            >
              {item.label}
              <span className="tabular-nums">{item.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
