import type { Currency, Named, Order, Point } from "@carsblock/contracts";

export type MappedOrder = Order & { originPoint: Point; destinationPoint: Point };

/** Заявки, которые можно нарисовать: обе точки известны и перевозка не отменена. */
export function onMap(orders: readonly Order[]) {
  return orders.filter(
    (order): order is MappedOrder => Boolean(order.originPoint && order.destinationPoint) && order.status !== "cancelled",
  );
}

/** Курсы не пересчитываем: суммы идут отдельно по валютам. */
export function sumByCurrency(orders: readonly Order[]) {
  const totals = new Map<Currency, number>();
  for (const { price, status } of orders) {
    if (!price || status === "cancelled") continue;
    totals.set(price.currency, (totals.get(price.currency) ?? 0) + price.amountMinor);
  }
  return [...totals]
    .map(([currency, amountMinor]) => ({ currency, amountMinor }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
}

export function loadByDriver(orders: readonly Order[], drivers: readonly Named[]) {
  return drivers
    .map((driver) => ({
      ...driver,
      active: orders.filter(
        (order) => order.driver?.id === driver.id && (order.status === "assigned" || order.status === "in_transit"),
      ).length,
    }))
    .sort((a, b) => b.active - a.active || a.name.localeCompare(b.name));
}
