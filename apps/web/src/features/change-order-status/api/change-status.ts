"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch, redirectIfSignedOut } from "@/shared/api";
import { routes, toApiErrorCode } from "@/shared/config";
import type { ChangeStatusState } from "../ui/status-actions";

export async function changeStatusAction(
  orderId: string,
  _: ChangeStatusState,
  data: FormData,
): Promise<ChangeStatusState> {
  try {
    await apiFetch(`/api/v1/orders/${encodeURIComponent(orderId)}/status`, {
      method: "POST",
      body: JSON.stringify({ status: data.get("status") }),
    });
  } catch (error) {
    redirectIfSignedOut(error);
    // Статус мог измениться в другой вкладке: показываем причину и свежие данные.
    revalidatePath(routes.order(orderId));
    return { errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  revalidatePath(routes.orders);
  revalidatePath(routes.order(orderId));
  return {};
}
