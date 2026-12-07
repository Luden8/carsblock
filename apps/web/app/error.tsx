"use client";

import { Button, EmptyState } from "@carsblock/ui";
import { useTranslations } from "next-intl";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations("system");
  return (
    <EmptyState
      title={t("errorTitle")}
      description={t("errorDescription")}
      action={<Button onClick={reset}>{t("retry")}</Button>}
    />
  );
}
