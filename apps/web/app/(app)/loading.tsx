import { Skeleton } from "@carsblock/ui";
import { useTranslations } from "next-intl";

export default function Loading() {
  const t = useTranslations("system");
  return (
    <div role="status" aria-label={t("loading")} className="flex flex-col gap-3">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-28" />
      <Skeleton className="h-28" />
    </div>
  );
}
