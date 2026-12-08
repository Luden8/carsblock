import "server-only";
import type { Me, Permission } from "@carsblock/contracts";
import { redirect } from "next/navigation";
import { cache } from "react";
import { routes } from "@/shared/config";
import { ApiError, apiFetch } from "./client";
import { readSessionToken } from "./session-cookie";

export const getSession = cache(async (): Promise<Me | null> => {
  if (!(await readSessionToken())) return null;
  try {
    return await apiFetch<Me>("/api/v1/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

export const can = (me: Me, permission: Permission) => me.permissions.includes(permission);

/**
 * Каждая закрытая страница вызывает это сама: layout не перепроверяется при переходах.
 * Настоящую защиту даёт API, здесь только правильный экран.
 */
export async function requireSession(permission?: Permission): Promise<Me> {
  const me = await getSession();
  if (!me) redirect(routes.login);
  if (permission && !can(me, permission)) redirect(routes.orders);
  return me;
}

/** Для server actions: истёкшая сессия ведёт на вход, остальные ошибки возвращаются вызывающему. */
export function redirectIfSignedOut(error: unknown) {
  if (error instanceof ApiError && error.status === 401) redirect(routes.login);
}
