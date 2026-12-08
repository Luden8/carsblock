const codes = [
  "validation",
  "not_found",
  "forbidden",
  "forbidden_transition",
  "conflict",
  "unauthorized",
  "bad_credentials",
  "too_many_attempts",
  "invite_invalid",
  "unavailable",
] as const;

export type ApiErrorCode = (typeof codes)[number];

/** Незнакомый код показываем как «сервис недоступен», а не как сырой текст сервера. */
export function toApiErrorCode(code: string | undefined): ApiErrorCode {
  return codes.find((known) => known === code) ?? "unavailable";
}
