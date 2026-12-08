import type { Order } from "@carsblock/contracts";
import { Avatar } from "@carsblock/ui";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { routes } from "@/shared/config";
import { formatDate, formatMoney } from "@/shared/lib";
import { OrderStatusBadge } from "./order-status-badge";
import { RouteLine } from "./route-line";

export const orderTitle = (order: Pick<Order, "number">) => `CB-${String(order.number).padStart(5, "0")}`;

/** link=false — внутри карточки-ссылки, вторую ссылку туда не вложить. */
function Driver({ order, link = false }: { order: Order; link?: boolean }) {
  const t = useTranslations();
  if (!order.driver && order.canAssignDriver) {
    return link ? (
      <Link href={routes.order(order.id)} className="font-semibold text-accent hover:underline">
        {t("assign.submit")}
      </Link>
    ) : (
      <span className="font-semibold text-accent">{t("assign.submit")}</span>
    );
  }
  return order.driver ? (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar name={order.driver.name} tone="info" className="size-7 text-xs" />
      <span className="truncate">{order.driver.name}</span>
    </span>
  ) : (
    <span className="text-muted">{t("fields.notAssigned")}</span>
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
            <Link href={routes.order(order.id)} className="block rounded-card bg-surface p-4 shadow-sm hover:bg-surface-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold break-words">{order.vehicle}</p>
                  <p className="text-sm text-muted">
                    {orderTitle(order)} · {order.clientName}
                  </p>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>
              <RouteLine from={order.origin} to={order.destination} status={order.status} className="mt-3 text-sm" />
              {showDriver || order.price ? (
                <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                  {showDriver ? <Driver order={order} /> : <span />}
                  {order.price ? (
                    <span className="font-semibold whitespace-nowrap tabular-nums">{formatMoney(order.price, locale)}</span>
                  ) : null}
                </div>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-card bg-surface px-2 shadow-sm lg:block">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted">
            <tr className="border-b border-border">
              <th scope="col" className="px-3 py-3 text-start font-medium">
                {t("vehicle")}
              </th>
              <th scope="col" className="w-1/3 px-3 py-3 text-start font-medium">
                {t("route")}
              </th>
              <th scope="col" className="px-3 py-3 text-start font-medium">
                {t("status")}
              </th>
              {showDriver ? (
                <th scope="col" className="px-3 py-3 text-start font-medium">
                  {t("driver")}
                </th>
              ) : null}
              {withPrice ? (
                <th scope="col" className="px-3 py-3 text-end font-medium">
                  {t("price")}
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-t border-border first:border-0 hover:bg-surface-2">
                <th scope="row" className="px-3 py-3 text-start font-normal">
                  <span className="block font-semibold">{order.vehicle}</span>
                  <span className="block text-muted">
                    <Link href={routes.order(order.id)} className="font-semibold whitespace-nowrap text-accent hover:underline">
                      {orderTitle(order)}
                    </Link>
                    {" · "}
                    {order.clientName}
                    {" · "}
                    <span className="whitespace-nowrap">{formatDate(order.createdAt, locale)}</span>
                  </span>
                </th>
                <td className="px-3 py-3">
                  <RouteLine from={order.origin} to={order.destination} status={order.status} />
                </td>
                <td className="px-3 py-3">
                  <OrderStatusBadge status={order.status} />
                </td>
                {showDriver ? (
                  <td className="px-3 py-3">
                    <Driver order={order} link />
                  </td>
                ) : null}
                {withPrice ? (
                  <td className="px-3 py-3 text-end font-semibold whitespace-nowrap tabular-nums">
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
