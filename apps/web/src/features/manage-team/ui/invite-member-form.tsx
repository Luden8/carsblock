"use client";

import type { Role } from "@carsblock/contracts";
import { Alert, Button, Card, SelectField, TextField, UserPlus } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { InviteMemberState } from "../model/state";
import { InviteLink } from "./invite-link";

export const roles: readonly Role[] = ["driver", "logist", "owner"];

type Props = {
  action: (state: InviteMemberState, data: FormData) => Promise<InviteMemberState>;
  initialState?: InviteMemberState;
};

export function InviteMemberForm({ action, initialState = {} }: Props) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(action, initialState);
  const loginError = state.fields?.login;

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-base font-semibold">{t("team.inviteTitle")}</h2>
      {state.errorCode && !state.fields ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
      <form action={formAction} noValidate className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_12rem_auto] lg:items-start">
        <TextField
          label={t("team.name")}
          name="name"
          defaultValue={state.values?.name}
          error={state.fields?.name ? t("errors.name") : undefined}
        />
        <TextField
          label={t("auth.login")}
          name="login"
          autoCapitalize="none"
          defaultValue={state.values?.login}
          error={loginError ? t(loginError === "taken" ? "errors.loginTaken" : "errors.login") : undefined}
        />
        <SelectField label={t("team.role")} name="role" key={state.values?.role} defaultValue={state.values?.role ?? "driver"}>
          {roles.map((role) => (
            <option key={role} value={role}>
              {t(`roles.${role}`)}
            </option>
          ))}
        </SelectField>
        <Button type="submit" disabled={pending} className="lg:mt-[1.625rem]">
          <UserPlus aria-hidden className="size-4" />
          {t("team.invite")}
        </Button>
      </form>
      {state.inviteToken ? <InviteLink token={state.inviteToken} /> : null}
    </Card>
  );
}
