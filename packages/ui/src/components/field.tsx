import { ChevronDown } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { a11yProps, controlStyles, FieldShell, type FieldProps } from "./field-shell";

export type TextFieldProps = FieldProps &
  ComponentProps<"input"> & {
    /** Значок в начале поля. */
    icon?: ReactNode;
    /** Кнопка или значок в конце поля. */
    trailing?: ReactNode;
  };

export function TextField({ label, error, hint, className, labelClassName, icon, trailing, ...props }: TextFieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className} labelClassName={labelClassName}>
      <div className="relative">
        {icon ? (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 start-0 flex w-11 items-center justify-center text-muted [&>svg]:size-5"
          >
            {icon}
          </span>
        ) : null}
        <input
          {...props}
          {...a11yProps(id, error, hint)}
          className={cn(controlStyles, icon && "ps-11", trailing && "pe-12")}
        />
        {trailing ? <span className="absolute inset-y-0 end-0 flex items-center">{trailing}</span> : null}
      </div>
    </FieldShell>
  );
}

export function SelectField({
  label,
  error,
  hint,
  className,
  labelClassName,
  ...props
}: FieldProps & ComponentProps<"select">) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className} labelClassName={labelClassName}>
      <div className="relative">
        {/* Системная стрелка прижата к краю, поэтому рисуем свою с нормальным отступом. */}
        <select {...props} {...a11yProps(id, error, hint)} className={cn(controlStyles, "appearance-none truncate pe-11")} />
        <ChevronDown aria-hidden className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      </div>
    </FieldShell>
  );
}
