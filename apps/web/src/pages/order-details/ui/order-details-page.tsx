import { ArrowLeft, Card, PageHeader } from "@carsblock/ui";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderProgress, OrderStatusBadge, orderTitle } from "@/entities/order";
import { assignDriverAction, AssignDriverForm } from "@/features/assign-driver";
import { applyRouteAction, BudgetCard, RouteChoice, saveBudgetAction } from "@/features/edit-budget";
import { can, getBudget, getOrder, listDrivers, requireSession } from "@/shared/api";
import { changeStatusAction, StatusActions } from "@/features/change-order-status";
import { mapTileUrl, routes } from "@/shared/config";
import { formatDate, formatMoney } from "@/shared/lib";
import { RouteMap, toRoutes } from "@/widgets/route-map";

export async function OrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireSession();
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const [t, locale, drivers, budget] = await Promise.all([
    getTranslations(),
    getLocale(),
    order.canAssignDriver ? listDrivers() : [],
    can(me, "budget:manage") ? getBudget(order.id) : null,
  ]);
  const facts = [
    ["client", order.clientName],
    ["vehicle", order.vehicle],
    ["vin", order.vin || t("fields.notSpecified")],
    ["origin", order.origin],
    ["destination", order.destination],
    ["driver", order.driver?.name ?? t("fields.notAssigned")],
    ...(order.price ? [["price", formatMoney(order.price, locale)] as const] : []),
    ["created", formatDate(order.createdAt, locale)],
  ] as const;
  const route = toRoutes([order], (value) => t(`status.${value}`));

  return (
    <>
      <Link
        href={routes.orders}
        className="-mb-2 flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-accent hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
        {t("details.back")}
      </Link>
      <PageHeader title={t("details.title", { number: orderTitle(order) })} actions={<OrderStatusBadge status={order.status} />} />
      <Card className="flex flex-col gap-5">
        <OrderProgress status={order.status} />
        {order.canAssignDriver ? (
          <AssignDriverForm drivers={drivers} current={order.driver?.id} action={assignDriverAction.bind(null, order.id)} />
        ) : null}
        <StatusActions allowed={order.allowedTransitions} action={changeStatusAction.bind(null, order.id)} />
      </Card>
      <Card>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map(([term, value]) => (
            <div key={term} className="min-w-0">
              <dt className="text-sm text-muted">{t(`fields.${term}`)}</dt>
              <dd className="mt-0.5 font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
      {budget && budget.options.length > 1 ? (
        <RouteChoice options={budget.options} apply={applyRouteAction.bind(null, order.id)} />
      ) : null}
      {budget ? (
        // Новые статьи из выбранного варианта пересоздают форму.
        <BudgetCard key={JSON.stringify(budget.lines)} budget={budget} action={saveBudgetAction.bind(null, order.id)} />
      ) : null}
      {route.length > 0 ? <RouteMap routes={route} tileUrl={mapTileUrl()} label={t("fields.route")} /> : null}
    </>
  );
}
