"use client";

import { TextField } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { routes } from "@/shared/config";

/** Показывается один раз: повторно эту ссылку получить нельзя, можно только выпустить новую. */
export function InviteLink({ token }: { token: string }) {
  const t = useTranslations("team");
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <TextField
      label={t("link")}
      hint={t("linkHint")}
      readOnly
      value={`${origin}${routes.invite}#${token}`}
      onFocus={(event) => event.currentTarget.select()}
    />
  );
}
