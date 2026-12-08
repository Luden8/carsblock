import { getTranslations } from "next-intl/server";

export { TeamPage as default } from "@/pages/team";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("team") };
}
