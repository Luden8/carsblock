"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { isLocale, localeCookie } from "@/shared/i18n";

export async function setLocaleAction(data: FormData) {
  const locale = data.get("locale");
  if (!isLocale(locale)) return;
  (await cookies()).set(localeCookie, locale, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/" });
  revalidatePath("/", "layout");
}
