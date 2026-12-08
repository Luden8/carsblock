import { getTranslations } from "next-intl/server";

export { OrdersPage as default } from "@/pages/orders";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getTranslations("nav"))("orders") };
}
