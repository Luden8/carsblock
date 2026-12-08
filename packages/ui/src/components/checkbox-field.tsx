import { useId, type ComponentProps } from "react";

/** Строка с флажком целиком нажимается и не ниже 44px. */
export function CheckboxField({ label, hint, ...props }: { label: string; hint?: string } & Omit<ComponentProps<"input">, "type">) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-start gap-3 py-1">
      <input
        {...props}
        id={id}
        type="checkbox"
        aria-describedby={hint ? `${id}-note` : undefined}
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-accent disabled:cursor-not-allowed"
      />
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-sm font-medium">
          {label}
        </label>
        {hint ? (
          <p id={`${id}-note`} className="text-sm text-muted">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
