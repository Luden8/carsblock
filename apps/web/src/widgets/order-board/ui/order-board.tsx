import type { Order, OrderStatus } from "@carsblock/contracts";
import { buttonStyles, EmptyState } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { countByStatus, OrderList } from "@/entities/order";
import { StatusFilter } from "@/features/filter-orders";
import { routes } from "@/shared/config";

type Props = { orders: Order[]; status?: OrderStatus; canCreate: boolean };

export function OrderBoard({ orders, status, canCreate }: Props) {
  const t = useTranslations("orders");
  const visible = status ? orders.filter((order) => order.status === status) : orders;

  if (orders.length === 0) {
    return canCreate ? (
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
      <EmptyState title={t("driverEmptyTitle")} description={t("driverEmptyDescription")} />
    );
  }

  return (
    <>
      <StatusFilter active={status} counts={countByStatus(orders)} total={orders.length} />
      {visible.length > 0 ? (
        <OrderList orders={visible} showDriver={canCreate} />
      ) : (
        <EmptyState title={t("nothingTitle")} description={t("nothingDescription")} />
      )}
    </>
  );
}
