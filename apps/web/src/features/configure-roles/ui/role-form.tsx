"use client";

import type { Permission, RoleSettings } from "@carsblock/contracts";
import { Alert, Button, Card, CheckboxField } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useActionState, useId } from "react";
import type { ApiErrorCode } from "@/shared/config";

export type RoleFormState = { saved?: boolean; errorCode?: ApiErrorCode };

type Props = {
  settings: RoleSettings;
  /** Все настраиваемые права в порядке показа. */
  permissions: Permission[];
  action: (state: RoleFormState, data: FormData) => Promise<RoleFormState>;
};

export function RoleForm({ settings, permissions, action }: Props) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(action, {});
  const titleId = useId();

  return (
    <form action={formAction} aria-labelledby={titleId} className="flex">
      <Card className="flex w-full flex-col gap-3">
        <h2 id={titleId} className="text-base font-semibold">
          {t(`roles.${settings.role}`)}
        </h2>
        {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
        {/* Сервер может добавить зависимые права: пересоздаём флажки по его ответу. */}
        <div key={settings.permissions.join()} className="flex flex-col gap-1">
          {permissions.map((permission) => (
            <CheckboxField
              key={permission}
              name="permissions"
              value={permission}
              label={t(`permissions.${permission as Exclude<Permission, "members:manage">}.title`)}
              hint={t(`permissions.${permission as Exclude<Permission, "members:manage">}.hint`)}
              defaultChecked={settings.permissions.includes(permission)}
              disabled={!settings.editable}
            />
          ))}
        </div>
        {settings.editable ? (
          <div className="mt-auto flex items-center gap-3 border-t border-border pt-4">
            <Button type="submit" disabled={pending}>
              {t("rolesPage.save")}
            </Button>
            <p role="status" className="text-sm text-muted">
              {state.saved && !pending ? t("rolesPage.saved") : ""}
            </p>
          </div>
        ) : (
          <p className="mt-auto border-t border-border pt-4 text-sm text-muted">{t("rolesPage.locked")}</p>
        )}
      </Card>
    </form>
  );
}
