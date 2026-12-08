import type { OrderStatus } from "@carsblock/contracts";
import { Badge } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { statusTones } from "../model/status";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const t = useTranslations("status");
  return <Badge tone={statusTones[status]}>{t(status)}</Badge>;
}
