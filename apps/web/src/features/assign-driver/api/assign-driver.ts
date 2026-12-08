"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch, redirectIfSignedOut } from "@/shared/api";
import { routes, toApiErrorCode } from "@/shared/config";
import type { AssignState } from "../ui/assign-driver-form";

export async function assignDriverAction(orderId: string, _: AssignState, data: FormData): Promise<AssignState> {
  let state: AssignState = {};
  try {
    await apiFetch(`/api/v1/orders/${encodeURIComponent(orderId)}/driver`, {
      method: "POST",
      body: JSON.stringify({ driverId: data.get("driverId") ?? "" }),
    });
  } catch (error) {
    redirectIfSignedOut(error);
    state = { errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  revalidatePath(routes.orders);
  revalidatePath(routes.order(orderId));
  return state;
}
