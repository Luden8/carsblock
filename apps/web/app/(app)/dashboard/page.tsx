import { getTranslations } from "next-intl/server";

export { DashboardPage as default } from "@/pages/dashboard";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("dashboard") };
}
