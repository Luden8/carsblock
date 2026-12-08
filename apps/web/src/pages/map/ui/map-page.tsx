import { PageHeader } from "@carsblock/ui";
import { getTranslations } from "next-intl/server";
import { listOrders, requireSession } from "@/shared/api";
import { mapTileUrl } from "@/shared/config";
import { MapBoard, toRoutes } from "@/widgets/route-map";

export async function MapPage() {
  await requireSession();
  const [orders, t, status] = await Promise.all([listOrders(), getTranslations("map"), getTranslations("status")]);
  const shown = toRoutes(orders, (value) => status(value));
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <MapBoard
        routes={shown}
        tileUrl={mapTileUrl()}
        withoutPoints={orders.filter((order) => order.status !== "cancelled").length - shown.length}
      />
    </>
  );
}
