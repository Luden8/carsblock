import { Check } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/** Флажок в виде кнопки-переключателя: для признаков внутри строк и панелей. */
export function ToggleChip({ label, className, ...props }: { label: string } & Omit<ComponentProps<"input">, "type">) {
  return (
    <label
      className={cn(
        "relative inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-full border border-border bg-surface ps-3 pe-4 text-sm font-semibold whitespace-nowrap select-none",
        "has-checked:border-transparent has-checked:bg-info-bg has-checked:text-info-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
        className,
      )}
    >
      <input {...props} type="checkbox" className="peer sr-only" />
      <span
        aria-hidden
        className="grid size-5 shrink-0 place-items-center rounded-full border border-border-strong text-transparent peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary"
      >
        <Check className="size-3.5" />
      </span>
      {label}
    </label>
  );
}
