import type { Order, OrderStatus } from "@carsblock/contracts";
import { buttonStyles, EmptyState } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { countByStatus, OrderList } from "@/entities/order";
import { StatusFilter } from "@/features/filter-orders";
import { routes } from "@/shared/config";

export function OrderBoard({ orders, status }: { orders: Order[]; status?: OrderStatus }) {
  const t = useTranslations("orders");
  const visible = status ? orders.filter((order) => order.status === status) : orders;
  return (
    <>
      <StatusFilter active={status} counts={countByStatus(orders)} total={orders.length} />
      {visible.length > 0 ? (
        <OrderList orders={visible} />
      ) : orders.length === 0 ? (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyDescription")}
          action={
            <Link href={routes.newOrder} className={buttonStyles()}>
              {t("create")}
            </Link>
          }
        />
      ) : (
        <EmptyState title={t("nothingTitle")} description={t("nothingDescription")} />
      )}
    </>
  );
}
