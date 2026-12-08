import { PageHeader } from "@carsblock/ui";
import { getTranslations } from "next-intl/server";
import { inviteMemberAction, InviteMemberForm, memberAction, MemberActions } from "@/features/manage-team";
import { listMembers, requireSession } from "@/shared/api";
import { TeamList } from "@/widgets/team-list";
import { TeamTabs } from "./team-tabs";

export async function TeamPage() {
  const me = await requireSession("members:manage");
  const [members, t] = await Promise.all([listMembers(), getTranslations("team")]);
  return (
    <>
      <PageHeader title={t("title")} description={me.company.name} />
      <TeamTabs current="members" />
      <InviteMemberForm action={inviteMemberAction} />
      <TeamList
        members={members}
        selfId={me.user.id}
        actions={(member) => <MemberActions member={member} action={memberAction.bind(null, member.id)} />}
      />
    </>
  );
}
