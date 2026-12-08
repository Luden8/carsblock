import { getTranslations } from "next-intl/server";

export { InvitePage as default } from "@/pages/invite";

export async function generateMetadata() {
  return { title: (await getTranslations("auth"))("inviteTitle") };
}
