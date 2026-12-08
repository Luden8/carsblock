import type { Named, Order, OrderStatus } from "@carsblock/contracts";
import { Avatar, cn } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { countByStatus, loadByDriver, OrderStatusBadge, orderTitle, sumByCurrency } from "@/entities/order";
import { routes } from "@/shared/config";
import { formatMoney } from "@/shared/lib";

// Первой идёт самая живая цифра: что сейчас в дороге.
const tiles: OrderStatus[] = ["in_transit", "new", "assigned", "delivered", "cancelled"];

export function SummaryPanel({ orders }: { orders: Order[] }) {
  const t = useTranslations("status");
  const counts = countByStatus(orders);
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {tiles.map((status, index) => (
        <li key={status} className={cn("flex", index === 0 && "col-span-2 sm:col-span-1 lg:col-span-2")}>
          <Link
            href={`${routes.orders}?status=${status}`}
            className={cn(
              "flex w-full flex-col rounded-card border px-4 py-3 shadow-sm",
              index === 0
                ? "border-primary bg-primary text-on-primary hover:bg-primary-hover"
                : "border-border bg-surface hover:bg-surface-2",
            )}
          >
            <span className="text-sm">{t(status)}</span>
            <span className="text-3xl font-semibold tracking-tight tabular-nums">{counts[status]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OrderRows({ orders, empty }: { orders: Order[]; empty: string }) {
  if (orders.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col divide-y divide-border">
      {orders.map((order) => (
        <li key={order.id}>
          <Link href={routes.order(order.id)} className="flex min-h-11 items-center justify-between gap-3 py-2 hover:text-accent">
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                {orderTitle(order)} · {order.vehicle}
              </span>
              <span className="block truncate text-sm text-muted">
                {order.origin} → {order.destination}
              </span>
            </span>
            <OrderStatusBadge status={order.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DriversPanel({ orders, drivers }: { orders: Order[]; drivers: Named[] }) {
  const t = useTranslations("dashboard");
  if (drivers.length === 0) return <p className="text-sm text-muted">{t("noDrivers")}</p>;
  const load = loadByDriver(orders, drivers);
  const most = Math.max(1, ...load.map((driver) => driver.active));
  return (
    <ul className="flex flex-col gap-2">
      {load.map((driver) => (
        <li key={driver.id} className="flex min-h-11 items-center gap-3 text-sm">
          <Avatar name={driver.name} tone="info" />
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-3">
              <span className="min-w-0 truncate font-medium">{driver.name}</span>
              <span className="whitespace-nowrap text-muted">{t("activeTrips", { count: driver.active })}</span>
            </div>
            <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(driver.active / most) * 100}%` }} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function RevenuePanel({ orders }: { orders: Order[] }) {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const totals = sumByCurrency(orders);
  if (totals.length === 0) return <p className="text-sm text-muted">{t("noRevenue")}</p>;
  return (
    <>
      <ul className="flex flex-col gap-1">
        {totals.map((total) => (
          <li key={total.currency} className="text-2xl font-bold tabular-nums">
            {formatMoney(total, locale)}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted">{t("revenueNote")}</p>
    </>
  );
}
