import { Card, PageHeader } from "@carsblock/ui";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderProgress, OrderStatusBadge, orderTitle } from "@/entities/order";
import { getOrder } from "@/shared/api";
import { changeStatusAction, StatusActions } from "@/features/change-order-status";
import { routes } from "@/shared/config";
import { formatDate, formatMoney } from "@/shared/lib";

export async function OrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const facts = [
    ["client", order.clientName],
    ["vehicle", order.vehicle],
    ["vin", order.vin || t("fields.notSpecified")],
    ["origin", order.origin],
    ["destination", order.destination],
    ["price", formatMoney(order.price, locale)],
    ["created", formatDate(order.createdAt, locale)],
  ] as const;

  return (
    <>
      <Link href={routes.orders} className="w-fit py-2 text-sm font-medium text-primary hover:underline">
        {t("details.back")}
      </Link>
      <PageHeader title={t("details.title", { number: orderTitle(order) })} actions={<OrderStatusBadge status={order.status} />} />
      <Card className="flex flex-col gap-5">
        <OrderProgress status={order.status} />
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
    </>
  );
}
