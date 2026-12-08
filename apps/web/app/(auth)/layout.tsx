import { Logo } from "@carsblock/ui";
import type { ReactNode } from "react";
import { LanguageSwitcher, setLocaleAction } from "@/features/switch-language";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <Logo />
        <LanguageSwitcher action={setLocaleAction} />
      </div>
      {children}
    </main>
  );
}
