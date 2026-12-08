import "server-only";
import type { Permission, RoleSettings, WidgetId } from "@carsblock/contracts";
import { apiFetch } from "./client";
import { redirectIfSignedOut } from "./session";

export async function getRoles() {
  try {
    return await apiFetch<{ permissions: Permission[]; roles: RoleSettings[] }>("/api/v1/roles");
  } catch (error) {
    redirectIfSignedOut(error);
    throw error;
  }
}

/** null — раскладку ещё не меняли. */
export async function getDashboardLayout() {
  try {
    return (await apiFetch<{ widgets: WidgetId[] | null }>("/api/v1/dashboard")).widgets;
  } catch (error) {
    redirectIfSignedOut(error);
    throw error;
  }
}
