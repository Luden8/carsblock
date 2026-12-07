import { buttonStyles, cn, PageHeader } from "@carsblock/ui";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { orderStatuses } from "@/entities/order";
import { listOrders } from "@/shared/api";
import { routes } from "@/shared/config";
import { OrderBoard } from "@/widgets/order-board";

export async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, orders, t, nav] = await Promise.all([
    searchParams,
    listOrders(),
    getTranslations("orders"),
    getTranslations("nav"),
  ]);
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Link href={routes.newOrder} className={cn(buttonStyles(), "hidden lg:inline-flex")}>
            {nav("newOrder")}
          </Link>
        }
      />
      <OrderBoard orders={orders} status={orderStatuses.find((item) => item === status)} />
    </>
  );
}
