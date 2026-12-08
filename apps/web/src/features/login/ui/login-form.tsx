"use client";

import type { Role } from "@carsblock/contracts";
import {
  Alert,
  AtSign,
  Avatar,
  Badge,
  Button,
  ChevronRight,
  Lock,
  LogIn,
  PasswordField,
  TextField,
} from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { roleTones } from "@/entities/member";
import type { ApiErrorCode } from "@/shared/config";

export type LoginState = { errorCode?: ApiErrorCode; login?: string };

export type DemoAccount = { role: Role; name: string; login: string; password: string };

type Props = {
  action: (state: LoginState, data: FormData) => Promise<LoginState>;
  initialState?: LoginState;
  /** Только в демо: вход одним касанием под каждым профилем. */
  demoAccounts?: DemoAccount[];
};

export function LoginForm({ action, initialState = {}, demoAccounts }: Props) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(action, initialState);
  return (
    <div className="flex flex-col gap-6">
      {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}

      {demoAccounts ? (
        <section aria-labelledby="demo-title" className="flex flex-col gap-3">
          <div>
            <h2 id="demo-title" className="text-base font-semibold">
              {t("auth.demoTitle")}
            </h2>
            <p className="text-sm text-muted">{t("auth.demoHint")}</p>
          </div>
          <ul className="flex flex-col gap-2">
            {demoAccounts.map((account) => (
              <li key={account.login}>
                <form action={formAction}>
                  <input type="hidden" name="login" value={account.login} />
                  <input type="hidden" name="password" value={account.password} />
                  <button
                    type="submit"
                    disabled={pending}
                    className="flex w-full items-center gap-3 rounded-card border border-border bg-surface p-3 text-start transition-colors hover:border-primary hover:bg-surface-2 disabled:opacity-60"
                  >
                    <Avatar name={account.name} tone={roleTones[account.role]} size="lg" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{account.name}</span>
                        <Badge tone={roleTones[account.role]}>{t(`roles.${account.role}`)}</Badge>
                      </span>
                      <span className="mt-0.5 block text-sm text-muted">{t(`auth.demoRole.${account.role}`)}</span>
                    </span>
                    <ChevronRight aria-hidden className="size-5 shrink-0 text-muted rtl:rotate-180" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-3 text-sm text-muted">
            <span aria-hidden className="h-px flex-1 bg-border" />
            {t("auth.demoOr")}
            <span aria-hidden className="h-px flex-1 bg-border" />
          </div>
        </section>
      ) : null}

      <form action={formAction} className="flex flex-col gap-4">
        <TextField
          label={t("auth.login")}
          name="login"
          icon={<AtSign />}
          defaultValue={state.login}
          autoComplete="username"
          autoCapitalize="none"
          required
        />
        <PasswordField
          label={t("auth.password")}
          name="password"
          icon={<Lock />}
          showLabel={t("auth.showPassword")}
          hideLabel={t("auth.hidePassword")}
          autoComplete="current-password"
          required
        />
        <Button type="submit" variant={demoAccounts ? "secondary" : "primary"} disabled={pending} block className="mt-2">
          <LogIn aria-hidden className="size-4 rtl:-scale-x-100" />
          {t("auth.signIn")}
        </Button>
      </form>

      {demoAccounts ? null : <p className="text-center text-sm text-muted">{t("auth.forgot")}</p>}
    </div>
  );
}
