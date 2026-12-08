import { buttonStyles, PageHeader, Plus } from "@carsblock/ui";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { orderStatuses } from "@/entities/order";
import { can, listOrders, requireSession } from "@/shared/api";
import { routes } from "@/shared/config";
import { OrderBoard } from "@/widgets/order-board";

export async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const me = await requireSession();
  const [{ status }, orders, t, nav] = await Promise.all([
    searchParams,
    listOrders(),
    getTranslations("orders"),
    getTranslations("nav"),
  ]);
  // Без права видеть всё человек видит только назначенные ему перевозки.
  const own = !can(me, "orders:read-all");
  const canCreate = can(me, "orders:create");
  return (
    <>
      <PageHeader
        title={t(own ? "driverTitle" : "title")}
        description={t(own ? "driverDescription" : "description")}
        actions={
          canCreate ? (
            <Link href={routes.newOrder} className={buttonStyles()}>
              <Plus aria-hidden className="size-4" />
              {nav("newOrder")}
            </Link>
          ) : undefined
        }
      />
      <OrderBoard orders={orders} status={orderStatuses.find((item) => item === status)} canCreate={canCreate} own={own} />
    </>
  );
}
