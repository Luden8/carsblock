import { useId, type ComponentProps } from "react";
import { a11yProps, controlStyles, FieldShell, type FieldProps } from "./field-shell";

export function TextField({ label, error, hint, className, ...props }: FieldProps & ComponentProps<"input">) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <input {...props} {...a11yProps(id, error, hint)} className={controlStyles} />
    </FieldShell>
  );
}

export function SelectField({ label, error, hint, className, ...props }: FieldProps & ComponentProps<"select">) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className}>
      <select {...props} {...a11yProps(id, error, hint)} className={controlStyles} />
    </FieldShell>
  );
}
