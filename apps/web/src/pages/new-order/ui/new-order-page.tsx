import { PageHeader } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { createOrderAction, CreateOrderForm } from "@/features/create-order";

export function NewOrderPage() {
  const t = useTranslations("nav");
  return (
    <>
      <PageHeader title={t("newOrder")} />
      <CreateOrderForm action={createOrderAction} />
    </>
  );
}
