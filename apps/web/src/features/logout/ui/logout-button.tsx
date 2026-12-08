"use client";

import { Button, LogOut } from "@carsblock/ui";
import { useTranslations } from "next-intl";

export function LogoutButton({ action }: { action: () => void | Promise<void> }) {
  const t = useTranslations("auth");
  return (
    <form action={action}>
      <Button type="submit" variant="ghost" aria-label={t("signOut")} title={t("signOut")} className="w-11 px-0">
        <LogOut aria-hidden className="size-5 rtl:-scale-x-100" />
      </Button>
    </form>
  );
}
