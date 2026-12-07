import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-primary text-on-primary hover:bg-primary-hover",
        secondary: "border border-border-strong bg-surface text-text hover:bg-surface-2",
        danger: "border border-danger bg-surface text-danger hover:bg-danger-bg",
        ghost: "text-muted hover:bg-surface-2 hover:text-text",
      },
      // md — 44px, минимальная цель для пальца; sm только для плотных таблиц на десктопе.
      size: { md: "min-h-11", sm: "min-h-9 px-3" },
      block: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "primary", size: "md", block: false },
  },
);

export type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonStyles>;

export function Button({ className, variant, size, block, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonStyles({ variant, size, block }), className)} {...props} />;
}
