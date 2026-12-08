"use client";

import { Alert, Button, TextField } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { ApiErrorCode } from "@/shared/config";

export type LoginState = { errorCode?: ApiErrorCode; login?: string };

type Props = { action: (state: LoginState, data: FormData) => Promise<LoginState>; initialState?: LoginState };

export function LoginForm({ action, initialState = {} }: Props) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(action, initialState);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
      <TextField
        label={t("auth.login")}
        name="login"
        defaultValue={state.login}
        autoComplete="username"
        autoCapitalize="none"
        required
      />
      <TextField label={t("auth.password")} name="password" type="password" autoComplete="current-password" required />
      <Button type="submit" disabled={pending} block>
        {t("auth.signIn")}
      </Button>
      <p className="text-sm text-muted">{t("auth.forgot")}</p>
    </form>
  );
}
