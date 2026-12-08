import "server-only";
import type { ApiErrorBody } from "@carsblock/contracts";
import { readSessionToken } from "./session-cookie";

/*
 * Браузер не ходит в API напрямую: запросы идут с сервера Next.js,
 * поэтому токен сессии не доступен клиентскому коду.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody,
  ) {
    super(body.message);
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const token = await readSessionToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${process.env.API_URL ?? "http://127.0.0.1:8180"}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(response.status, body ?? { code: "unavailable", message: "service is unavailable" });
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
