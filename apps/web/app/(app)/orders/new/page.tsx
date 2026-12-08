import { getTranslations } from "next-intl/server";

export { NewOrderPage as default } from "@/pages/new-order";

export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("newOrder") };
}
