import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn";

// text-base (16px) на телефоне, иначе iOS увеличивает страницу при фокусе.
export const controlStyles =
  "min-h-11 w-full rounded-control border border-border-strong bg-surface px-3 text-base text-text placeholder:text-muted aria-invalid:border-danger sm:text-sm";

export type FieldProps = {
  label: string;
  error?: string;
  hint?: string;
  /** Например, спрятать подпись там, где её заменяет заголовок колонки. */
  labelClassName?: string;
};

export function FieldShell({
  id,
  label,
  labelProps,
  error,
  hint,
  className,
  labelClassName,
  children,
}: FieldProps & { id: string; labelProps?: ComponentProps<"label">; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} {...labelProps} className={cn("text-sm font-medium", labelClassName)}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-note`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-note`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function a11yProps(id: string, error?: string, hint?: string) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? `${id}-note` : undefined,
  };
}
