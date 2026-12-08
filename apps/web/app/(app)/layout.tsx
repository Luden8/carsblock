import type { ReactNode } from "react";
import { logoutAction, LogoutButton } from "@/features/logout";
import { LanguageSwitcher, setLocaleAction } from "@/features/switch-language";
import { requireSession } from "@/shared/api";
import { AppShell } from "@/widgets/app-shell";

export default async function Layout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      me={await requireSession()}
      languageSwitcher={<LanguageSwitcher action={setLocaleAction} />}
      logout={<LogoutButton action={logoutAction} />}
    >
      {children}
    </AppShell>
  );
}
