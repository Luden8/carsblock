"use server";

import { redirect } from "next/navigation";
import { ApiError, apiFetch, writeSessionToken } from "@/shared/api";
import { routes, toApiErrorCode } from "@/shared/config";
import type { LoginState } from "../ui/login-form";

export async function loginAction(_: LoginState, data: FormData): Promise<LoginState> {
  const login = String(data.get("login") ?? "");
  let token: string;
  try {
    ({ token } = await apiFetch<{ token: string }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ login, password: String(data.get("password") ?? "") }),
    }));
  } catch (error) {
    return { login, errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  await writeSessionToken(token);
  redirect(routes.orders);
}
