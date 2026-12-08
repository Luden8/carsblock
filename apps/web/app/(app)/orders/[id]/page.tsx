import { getTranslations } from "next-intl/server";

export { OrderDetailsPage as default } from "@/pages/order-details";

export async function generateMetadata() {
  return { title: (await getTranslations("details"))("pageTitle") };
}
