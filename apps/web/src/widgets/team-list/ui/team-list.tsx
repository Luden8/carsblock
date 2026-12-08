import type { Member } from "@carsblock/contracts";
import { Avatar, Badge, Card } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { roleTones } from "@/entities/member";

/** Действия приходят слотом: так серверный код не попадает в Storybook. */
type Props = { members: Member[]; selfId: string; actions: (member: Member) => ReactNode };

export function TeamList({ members, selfId, actions }: Props) {
  const t = useTranslations();
  return (
    <ul className="flex flex-col gap-3">
      {members.map((member) => (
        <li key={member.id}>
          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={member.name} tone={member.active ? roleTones[member.role] : "neutral"} size="lg" />
                <div className="min-w-0">
                  <p className="font-semibold break-words">{member.name}</p>
                  <p className="text-sm break-all text-muted">{member.login}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone={roleTones[member.role]}>{t(`roles.${member.role}`)}</Badge>
                {member.id === selfId ? <Badge>{t("team.you")}</Badge> : null}
                {!member.active ? <Badge tone="danger">{t("team.disabled")}</Badge> : null}
                {member.active && member.pending ? <Badge tone="warning">{t("team.pending")}</Badge> : null}
              </div>
            </div>
            {member.id === selfId ? null : actions(member)}
          </Card>
        </li>
      ))}
    </ul>
  );
}
