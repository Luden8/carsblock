"use client";

import type { Member } from "@carsblock/contracts";
import { Alert, Button, SelectField } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { MemberActionState } from "../model/state";
import { InviteLink } from "./invite-link";
import { roles } from "./invite-member-form";

type Props = {
  member: Member;
  action: (state: MemberActionState, data: FormData) => Promise<MemberActionState>;
};

export function MemberActions({ member, action }: Props) {
  const t = useTranslations();
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-3 border-t border-border pt-4">
      {state.errorCode ? <Alert>{t(`errors.api.${state.errorCode}`)}</Alert> : null}
      <div className="flex flex-wrap items-end gap-2">
        <SelectField
          label={t("team.roleOf", { name: member.name })}
          name="role"
          key={member.role}
          defaultValue={member.role}
          className="w-full sm:w-52"
        >
          {roles.map((role) => (
            <option key={role} value={role}>
              {t(`roles.${role}`)}
            </option>
          ))}
        </SelectField>
        <Button type="submit" name="intent" value="role" variant="secondary" disabled={pending}>
          {t("team.saveRole")}
        </Button>
        {member.active ? (
          <>
            <Button type="submit" name="intent" value="link" variant="secondary" disabled={pending}>
              {t("team.newLink")}
            </Button>
            <Button type="submit" name="intent" value="disable" variant="danger" disabled={pending}>
              {t("team.disable")}
            </Button>
          </>
        ) : (
          <Button type="submit" name="intent" value="enable" disabled={pending}>
            {t("team.enable")}
          </Button>
        )}
      </div>
      {state.inviteToken ? <InviteLink token={state.inviteToken} /> : null}
    </form>
  );
}
