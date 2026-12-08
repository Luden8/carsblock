import { Card, PageHeader } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { acceptInviteAction, InviteForm } from "@/features/accept-invite";

export function InvitePage() {
  const t = useTranslations("auth");
  return (
    <Card className="flex flex-col gap-5">
      <PageHeader title={t("inviteTitle")} description={t("inviteSubtitle")} />
      <InviteForm action={acceptInviteAction} />
    </Card>
  );
}
