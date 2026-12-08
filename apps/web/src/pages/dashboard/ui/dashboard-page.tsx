import { getTranslations } from "next-intl/server";
import { saveDashboardAction } from "@/features/arrange-dashboard";
import { can, getDashboardLayout, listDrivers, listOrders, requireSession } from "@/shared/api";
import { mapTileUrl } from "@/shared/config";
import { DashboardGrid, type DashboardWidget } from "@/widgets/dashboard-grid";
import { RouteMap, toRoutes } from "@/widgets/route-map";
import { DriversPanel, OrderRows, RevenuePanel, SummaryPanel } from "./panels";

export async function DashboardPage() {
  const me = await requireSession("orders:read-all");
  const assigns = can(me, "orders:assign");
  const [orders, drivers, saved, t, status] = await Promise.all([
    listOrders(),
    assigns ? listDrivers() : [],
    getDashboardLayout(),
    getTranslations("dashboard"),
    getTranslations("status"),
  ]);

  // Порядок по умолчанию: он же раскладывается по трём колонкам без дыр.
  const widgets: DashboardWidget[] = [
    { id: "summary", title: t("summary"), content: <SummaryPanel orders={orders} />, span: 3, bare: true },
  ];
  if (assigns) {
    widgets.push(
      {
        id: "unassigned",
        title: t("unassigned"),
        span: 2,
        content: <OrderRows orders={orders.filter((order) => order.status === "new").slice(0, 5)} empty={t("noUnassigned")} />,
      },
      { id: "drivers", title: t("drivers"), content: <DriversPanel orders={orders} drivers={drivers} /> },
    );
  }
  widgets.push({
    id: "map",
    title: t("map"),
    span: 2,
    content: (
      <RouteMap
        // Доставленные на обзоре только мешают: здесь то, что ещё в работе.
        routes={toRoutes(
          orders.filter((order) => order.status !== "delivered"),
          (value) => status(value),
        )}
        tileUrl={mapTileUrl()}
        label={t("map")}
      />
    ),
  });
  if (can(me, "prices:read")) {
    widgets.push({ id: "revenue", title: t("revenue"), content: <RevenuePanel orders={orders} /> });
  }
  widgets.push({
    id: "recent",
    title: t("recent"),
    span: 3,
    content: <OrderRows orders={orders.slice(0, 5)} empty={t("noOrders")} />,
  });

  return (
    <DashboardGrid
      widgets={widgets}
      saved={saved}
      save={saveDashboardAction}
      title={t("title")}
      description={t("description")}
    />
  );
}
