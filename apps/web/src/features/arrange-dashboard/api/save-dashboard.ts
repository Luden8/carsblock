"use server";

import type { WidgetId } from "@carsblock/contracts";
import { revalidatePath } from "next/cache";
import { ApiError, apiFetch, redirectIfSignedOut } from "@/shared/api";
import { routes, toApiErrorCode, type ApiErrorCode } from "@/shared/config";

export async function saveDashboardAction(widgets: WidgetId[]): Promise<{ errorCode?: ApiErrorCode }> {
  try {
    await apiFetch("/api/v1/dashboard", { method: "POST", body: JSON.stringify({ widgets }) });
  } catch (error) {
    redirectIfSignedOut(error);
    return { errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  revalidatePath(routes.dashboard);
  return {};
}
