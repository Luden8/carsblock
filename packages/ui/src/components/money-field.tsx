import { ChevronDown } from "lucide-react";
import { useId, type ComponentProps } from "react";
import { cn } from "../lib/cn";
import { a11yProps, FieldShell, type FieldProps } from "./field-shell";

type Props = FieldProps &
  Omit<ComponentProps<"input">, "type"> & {
    currencies: readonly string[];
    currencyName: string;
    /** Доступное имя списка валют. */
    currencyLabel: string;
    defaultCurrency?: string;
  };

/** Сумма и валюта в одной рамке. */
export function MoneyField({
  label,
  error,
  hint,
  className,
  labelClassName,
  currencies,
  currencyName,
  currencyLabel,
  defaultCurrency,
  ...props
}: Props) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={className} labelClassName={labelClassName}>
      <div className={cn("flex rounded-control border border-border-strong bg-surface", error && "border-danger")}>
        <input
          inputMode="decimal"
          {...props}
          {...a11yProps(id, error, hint)}
          className="min-h-[2.625rem] w-full min-w-0 rounded-s-control bg-transparent px-3 text-base text-text tabular-nums placeholder:text-muted sm:text-sm"
        />
        <span className="relative shrink-0 border-s border-border">
          <select
            name={currencyName}
            aria-label={currencyLabel}
            defaultValue={defaultCurrency}
            className="min-h-[2.625rem] cursor-pointer appearance-none rounded-e-control bg-surface ps-3 pe-8 text-base font-semibold text-text sm:text-sm"
          >
            {currencies.map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute end-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        </span>
      </div>
    </FieldShell>
  );
}
