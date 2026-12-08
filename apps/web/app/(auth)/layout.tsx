import type { ReactNode } from "react";
import { LanguageSwitcher, setLocaleAction } from "@/features/switch-language";
import { AuthShell } from "@/widgets/auth-shell";

export default function Layout({ children }: { children: ReactNode }) {
  return <AuthShell languageSwitcher={<LanguageSwitcher action={setLocaleAction} />}>{children}</AuthShell>;
}
