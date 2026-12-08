import { Card, PageHeader } from "@carsblock/ui";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { loginAction, LoginForm } from "@/features/login";
import { getSession } from "@/shared/api";
import { routes } from "@/shared/config";
import { demoAccounts } from "../model/demo-accounts";

export async function LoginPage() {
  if (await getSession()) redirect(routes.orders);
  const t = await getTranslations("auth");
  return (
    <Card className="flex flex-col gap-5">
      <PageHeader title={t("title")} description={t("subtitle")} />
      <LoginForm action={loginAction} demoAccounts={process.env.DEMO === "true" ? [...demoAccounts] : undefined} />
    </Card>
  );
}
