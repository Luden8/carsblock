import type { Order } from "@carsblock/contracts";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { routes } from "@/shared/config";
import { formatDate, formatMoney } from "@/shared/lib";
import { OrderStatusBadge } from "./order-status-badge";

export const orderTitle = (order: Pick<Order, "number">) => `CB-${String(order.number).padStart(5, "0")}`;

function Direction({ from, to }: { from: string; to: string }) {
  return (
    <>
      {from}
      <span aria-hidden className="mx-1.5 inline-block text-muted rtl:-scale-x-100">
        →
      </span>
      <span className="sr-only"> — </span>
      {to}
    </>
  );
}

/** Телефон — карточки, от lg — таблица. */
export function OrderList({ orders, showDriver = true }: { orders: Order[]; showDriver?: boolean }) {
  const t = useTranslations("fields");
  const locale = useLocale();
  // Водителю API не отдаёт цены: колонку не показываем вовсе.
  const withPrice = orders.some((order) => order.price);
  return (
    <>
      <ul className="flex flex-col gap-3 lg:hidden">
        {orders.map((order) => (
          <li key={order.id}>
            <Link
              href={routes.order(order.id)}
              className="block rounded-card border border-border bg-surface p-4 hover:border-border-strong"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-muted">{orderTitle(order)}</span>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="mt-2 text-base font-semibold break-words">{order.vehicle}</p>
              <p className="mt-0.5 text-sm break-words">
                <Direction from={order.origin} to={order.destination} />
              </p>
              {showDriver && order.driver ? (
                <p className="mt-1 truncate text-sm text-muted">
                  {t("driver")}: {order.driver.name}
                </p>
              ) : null}
              <div className="mt-3 flex items-end justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-muted">{order.clientName}</span>
                {order.price ? (
                  <span className="font-semibold whitespace-nowrap tabular-nums">{formatMoney(order.price, locale)}</span>
                ) : null}
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-card border border-border bg-surface lg:block">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-xs text-muted">
            <tr>
              {(["order", "vehicle", "route", "client", "status", "created"] as const).map((column) => (
                <th key={column} scope="col" className="px-4 py-2.5 text-start font-semibold">
                  {t(column)}
                </th>
              ))}
              {withPrice ? (
                <th scope="col" className="px-4 py-2.5 text-end font-semibold">
                  {t("price")}
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-t border-border hover:bg-surface-2">
                <th scope="row" className="px-4 py-3 text-start">
                  <Link href={routes.order(order.id)} className="font-semibold whitespace-nowrap text-primary hover:underline">
                    {orderTitle(order)}
                  </Link>
                </th>
                <td className="px-4 py-3 font-medium">{order.vehicle}</td>
                <td className="px-4 py-3">
                  <Direction from={order.origin} to={order.destination} />
                </td>
                <td className="px-4 py-3 text-muted">{order.clientName}</td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={order.status} />
                  {showDriver && order.driver ? <p className="mt-1 text-xs text-muted">{order.driver.name}</p> : null}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(order.createdAt, locale)}</td>
                {withPrice ? (
                  <td className="px-4 py-3 text-end font-semibold whitespace-nowrap tabular-nums">
                    {order.price ? formatMoney(order.price, locale) : "—"}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
