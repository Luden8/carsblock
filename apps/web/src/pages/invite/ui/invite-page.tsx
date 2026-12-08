import { PageHeader } from "@carsblock/ui";
import { useTranslations } from "next-intl";
import { acceptInviteAction, InviteForm } from "@/features/accept-invite";

export function InvitePage() {
  const t = useTranslations("auth");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("inviteTitle")} description={t("inviteSubtitle")} />
      <InviteForm action={acceptInviteAction} />
    </div>
  );
}
