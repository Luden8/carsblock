import type { Order, OrderStatus } from "@carsblock/contracts";
import { onMap, orderTitle } from "@/entities/order";
import { routes } from "@/shared/config";
import type { MapRoute } from "../ui/route-map";

export function toRoutes(orders: Order[], statusLabel: (status: OrderStatus) => string): MapRoute[] {
  return onMap(orders).map((order) => ({
    id: order.id,
    href: routes.order(order.id),
    title: orderTitle(order),
    vehicle: order.vehicle,
    direction: `${order.origin} → ${order.destination}`,
    status: order.status,
    statusLabel: statusLabel(order.status),
    from: order.originPoint,
    to: order.destinationPoint,
  }));
}
