import { getTranslations } from "next-intl/server";

export { LoginPage as default } from "@/pages/login";

export async function generateMetadata() {
  return { title: (await getTranslations("auth"))("title") };
}
