import type { ApiErrorCode } from "@/shared/config";

export type InviteMemberState = {
  inviteToken?: string;
  errorCode?: ApiErrorCode;
  fields?: { name?: "invalid"; login?: "invalid" | "taken" };
  values?: { name: string; login: string; role: string };
};

export type MemberActionState = { errorCode?: ApiErrorCode; inviteToken?: string };
