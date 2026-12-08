import { PageHeader } from "@carsblock/ui";
import { getTranslations } from "next-intl/server";
import { RoleForm, setRoleAction } from "@/features/configure-roles";
import { getRoles, requireSession } from "@/shared/api";
import { TeamTabs } from "./team-tabs";

export async function RolesPage() {
  await requireSession("members:manage");
  const [{ permissions, roles }, t] = await Promise.all([getRoles(), getTranslations("rolesPage")]);
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <TeamTabs current="roles" />
      <div className="grid gap-4 lg:grid-cols-3">
        {roles.map((settings) => (
          <RoleForm
            key={settings.role}
            settings={settings}
            permissions={permissions}
            action={setRoleAction.bind(null, settings.role)}
          />
        ))}
      </div>
    </>
  );
}
