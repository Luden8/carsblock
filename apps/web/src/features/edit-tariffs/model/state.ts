import type { ApiErrorCode } from "@/shared/config";

export type SaveState = { saved?: boolean; errorCode?: ApiErrorCode; invalid?: string[] };
