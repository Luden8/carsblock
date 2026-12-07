const codes = ["validation", "not_found", "forbidden_transition", "conflict", "unauthorized", "unavailable"] as const;

export type ApiErrorCode = (typeof codes)[number];

/** Незнакомый код показываем как «сервис недоступен», а не как сырой текст сервера. */
export function toApiErrorCode(code: string | undefined): ApiErrorCode {
  return codes.find((known) => known === code) ?? "unavailable";
}
