import { PageHeader } from "@carsblock/ui";
import { getTranslations } from "next-intl/server";
import { createOrderAction, CreateOrderForm } from "@/features/create-order";
import { requireSession } from "@/shared/api";

export async function NewOrderPage() {
  await requireSession("orders:create");
  const t = await getTranslations("nav");
  return (
    <>
      <PageHeader title={t("newOrder")} />
      <CreateOrderForm action={createOrderAction} />
    </>
  );
}
