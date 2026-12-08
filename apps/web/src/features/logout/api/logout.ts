"use server";

import { redirect } from "next/navigation";
import { apiFetch, clearSessionToken } from "@/shared/api";
import { routes } from "@/shared/config";

export async function logoutAction() {
  try {
    await apiFetch("/api/v1/auth/logout", { method: "POST" });
  } catch {
    // Выход должен срабатывать, даже если API недоступен или сессия уже истекла.
  }
  await clearSessionToken();
  redirect(routes.login);
}
