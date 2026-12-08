"use client";

import { Alert, Button, Lock, LogIn, PasswordField } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useActionState, useSyncExternalStore } from "react";
import type { ApiErrorCode } from "@/shared/config";

export type InviteState = { errorCode?: ApiErrorCode; weakPassword?: boolean };

type Props = { action: (state: InviteState, data: FormData) => Promise<InviteState>; initialState?: InviteState };

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

/**
 * Токен берётся из части адреса после «#»: браузер не отправляет её серверу,
 * поэтому приглашение не оседает в журналах веб-сервера и прокси.
 */
export function InviteForm({ action, initialState = {} }: Props) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(action, initialState);
  const token = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
      <input type="hidden" name="token" value={token} />
      <PasswordField
        label={t("auth.newPassword")}
        name="password"
        icon={<Lock />}
        showLabel={t("auth.showPassword")}
        hideLabel={t("auth.hidePassword")}
        autoComplete="new-password"
        hint={t("auth.passwordRule")}
        error={state.weakPassword ? t("auth.passwordRule") : undefined}
        required
      />
      <Button type="submit" disabled={pending} block>
        <LogIn aria-hidden className="size-4 rtl:-scale-x-100" />
        {t("auth.saveAndSignIn")}
      </Button>
    </form>
  );
}
