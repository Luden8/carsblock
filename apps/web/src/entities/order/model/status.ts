import type { OrderStatus } from "@carsblock/contracts";
import type { BadgeTone } from "@carsblock/ui";

// Подписи статусов лежат в переводах: status.<код>.
export const statusTones: Record<OrderStatus, BadgeTone> = {
  new: "info",
  assigned: "violet",
  in_transit: "warning",
  delivered: "success",
  cancelled: "neutral",
};

export const orderStatuses = Object.keys(statusTones) as OrderStatus[];

const route: OrderStatus[] = ["new", "assigned", "in_transit", "delivered"];

export type RouteStep = { status: OrderStatus; state: "done" | "current" | "todo" };

export function routeProgress(status: OrderStatus): RouteStep[] {
  const at = route.indexOf(status);
  if (at === -1) return [];
  const finished = at === route.length - 1;
  return route.map((step, index) => ({
    status: step,
    state: index < at || finished ? "done" : index === at ? "current" : "todo",
  }));
}

export function countByStatus(orders: ReadonlyArray<{ status: OrderStatus }>) {
  const counts = Object.fromEntries(orderStatuses.map((status) => [status, 0])) as Record<OrderStatus, number>;
  for (const order of orders) counts[order.status] += 1;
  return counts;
}
