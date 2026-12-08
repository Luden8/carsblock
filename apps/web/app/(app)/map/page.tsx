import { getTranslations } from "next-intl/server";

export { MapPage as default } from "@/pages/map";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("map") };
}
