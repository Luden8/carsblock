"use client";

import { Button } from "@carsblock/ui";
import { useTranslations } from "next-intl";

export function LogoutButton({ action }: { action: () => void | Promise<void> }) {
  const t = useTranslations("auth");
  return (
    <form action={action}>
      <Button type="submit" variant="ghost">
        {t("signOut")}
      </Button>
    </form>
  );
}
