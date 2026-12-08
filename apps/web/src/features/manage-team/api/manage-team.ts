"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch, redirectIfSignedOut } from "@/shared/api";
import { routes, toApiErrorCode } from "@/shared/config";
import type { InviteMemberState, MemberActionState } from "../model/state";

export async function inviteMemberAction(_: InviteMemberState, data: FormData): Promise<InviteMemberState> {
  const values = {
    name: String(data.get("name") ?? ""),
    login: String(data.get("login") ?? ""),
    role: String(data.get("role") ?? ""),
  };
  try {
    const { inviteToken } = await apiFetch<{ inviteToken: string }>("/api/v1/members", {
      method: "POST",
      body: JSON.stringify(values),
    });
    revalidatePath(routes.team);
    return { inviteToken };
  } catch (error) {
    redirectIfSignedOut(error);
    if (!(error instanceof ApiError)) return { values, errorCode: "unavailable" };
    return {
      values,
      errorCode: toApiErrorCode(error.body.code),
      fields: error.body.fields as InviteMemberState["fields"],
    };
  }
}

export async function memberAction(memberId: string, _: MemberActionState, data: FormData): Promise<MemberActionState> {
  const intent = data.get("intent");
  const path = `/api/v1/members/${encodeURIComponent(memberId)}`;
  try {
    if (intent === "link") {
      const { inviteToken } = await apiFetch<{ inviteToken: string }>(`${path}/invite`, { method: "POST" });
      return { inviteToken };
    }
    const change = intent === "role" ? { role: data.get("role") } : { active: intent === "enable" };
    await apiFetch(path, { method: "POST", body: JSON.stringify(change) });
  } catch (error) {
    redirectIfSignedOut(error);
    return { errorCode: toApiErrorCode(error instanceof ApiError ? error.body.code : undefined) };
  }
  revalidatePath(routes.team);
  return {};
}
