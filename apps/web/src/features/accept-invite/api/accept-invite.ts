"use server";

import { redirect } from "next/navigation";
import { ApiError, apiFetch, writeSessionToken } from "@/shared/api";
import { routes, toApiErrorCode } from "@/shared/config";
import type { InviteState } from "../ui/invite-form";

export async function acceptInviteAction(_: InviteState, data: FormData): Promise<InviteState> {
  let token: string;
  try {
    ({ token } = await apiFetch<{ token: string }>("/api/v1/auth/invite", {
      method: "POST",
      body: JSON.stringify({ token: String(data.get("token") ?? ""), password: String(data.get("password") ?? "") }),
    }));
  } catch (error) {
    if (error instanceof ApiError && error.body.fields?.password) return { weakPassword: true };
    return { errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  await writeSessionToken(token);
  redirect(routes.orders);
}
