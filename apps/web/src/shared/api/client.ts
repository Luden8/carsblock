import "server-only";
import type { ApiErrorBody } from "@carsblock/contracts";

/*
 * Браузер не ходит в API напрямую: запросы идут с сервера Next.js,
 * поэтому идентификатор тенанта и будущие токены не попадают на клиент.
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
  // Временно, до авторизации. API принимает заголовок только при APP_ENV=development.
  const tenant = process.env.DEV_TENANT_ID ?? "00000000-0000-4000-8000-000000000001";
  headers.set("X-Tenant-ID", tenant);

  const response = await fetch(`${process.env.API_URL ?? "http://127.0.0.1:8180"}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(response.status, body ?? { code: "unavailable", message: "service is unavailable" });
  }
  return (await response.json()) as T;
}
