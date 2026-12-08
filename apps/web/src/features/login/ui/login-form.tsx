"use client";

import type { Role } from "@carsblock/contracts";
import { Alert, Button, TextField } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { ApiErrorCode } from "@/shared/config";

export type LoginState = { errorCode?: ApiErrorCode; login?: string };

export type DemoAccount = { role: Role; login: string; password: string };

type Props = {
  action: (state: LoginState, data: FormData) => Promise<LoginState>;
  initialState?: LoginState;
  /** Только в демо: вход одной кнопкой под каждой ролью. */
  demoAccounts?: DemoAccount[];
};

export function LoginForm({ action, initialState = {}, demoAccounts }: Props) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(action, initialState);
  return (
    <div className="flex flex-col gap-5">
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
      {demoAccounts ? null : <p className="text-sm text-muted">{t("auth.forgot")}</p>}
    </form>
    {demoAccounts ? (
      <section aria-labelledby="demo-title" className="flex flex-col gap-3 border-t border-border pt-4">
        <div>
          <h2 id="demo-title" className="text-base font-semibold">
            {t("auth.demoTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("auth.demoHint")}</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {demoAccounts.map((account) => (
            <form key={account.login} action={formAction}>
              <input type="hidden" name="login" value={account.login} />
              <input type="hidden" name="password" value={account.password} />
              <Button type="submit" variant="secondary" disabled={pending} block>
                {t(`roles.${account.role}`)}
              </Button>
            </form>
          ))}
        </div>
      </section>
    ) : null}
    </div>
  );
}
