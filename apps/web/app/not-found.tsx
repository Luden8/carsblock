import { buttonStyles, EmptyState } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";

export default function NotFound() {
  const t = useTranslations("system");
  return (
    <EmptyState
      title={t("notFoundTitle")}
      description={t("notFoundDescription")}
      action={
        <Link href="/orders" className={buttonStyles()}>
          {t("toOrders")}
        </Link>
      }
    />
  );
}
