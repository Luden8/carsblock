import { getTranslations } from "next-intl/server";

export { TariffsPage as default } from "@/pages/team";

export async function generateMetadata() {
  return { title: (await getTranslations("tariffs"))("title") };
}
