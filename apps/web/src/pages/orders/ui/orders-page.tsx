import { buttonStyles, cn, PageHeader, Plus } from "@carsblock/ui";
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
  const driver = me.role === "driver";
  const canCreate = can(me, "orders:create");
  return (
    <>
      <PageHeader
        title={t(driver ? "driverTitle" : "title")}
        description={t(driver ? "driverDescription" : "description")}
        actions={
          canCreate ? (
            <Link href={routes.newOrder} className={cn(buttonStyles(), "hidden lg:inline-flex")}>
              <Plus aria-hidden className="size-4" />
              {nav("newOrder")}
            </Link>
          ) : undefined
        }
      />
      <OrderBoard orders={orders} status={orderStatuses.find((item) => item === status)} canCreate={canCreate} />
    </>
  );
}
