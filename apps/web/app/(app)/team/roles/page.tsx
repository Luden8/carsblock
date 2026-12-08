import { getTranslations } from "next-intl/server";

export { RolesPage as default } from "@/pages/team";

export async function generateMetadata() {
  return { title: (await getTranslations("rolesPage"))("title") };
}
