import type { Order, OrderStatus } from "@carsblock/contracts";
import { buttonStyles, EmptyState } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { countByStatus, OrderList } from "@/entities/order";
import { StatusFilter } from "@/features/filter-orders";
import { routes } from "@/shared/config";

type Props = {
  orders: Order[];
  status?: OrderStatus;
  canCreate: boolean;
  /** Человек видит только назначенные ему перевозки. */
  own?: boolean;
};

export function OrderBoard({ orders, status, canCreate, own = false }: Props) {
  const t = useTranslations("orders");
  const visible = status ? orders.filter((order) => order.status === status) : orders;

  if (orders.length === 0) {
    if (own) return <EmptyState title={t("driverEmptyTitle")} description={t("driverEmptyDescription")} />;
    return (
      <EmptyState
        title={t("emptyTitle")}
        description={t(canCreate ? "emptyDescription" : "description")}
        action={
          canCreate ? (
            <Link href={routes.newOrder} className={buttonStyles()}>
              {t("create")}
            </Link>
          ) : undefined
        }
      />
    );
  }

  return (
    <>
      <StatusFilter active={status} counts={countByStatus(orders)} total={orders.length} />
      {visible.length > 0 ? (
        <OrderList orders={visible} showDriver={!own} />
      ) : (
        <EmptyState title={t("nothingTitle")} description={t("nothingDescription")} />
      )}
    </>
  );
}
