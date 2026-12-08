import { getTranslations } from "next-intl/server";

export { PlannerPage as default } from "@/pages/planner";

export async function generateMetadata() {
  return { title: (await getTranslations("planner"))("title") };
}
