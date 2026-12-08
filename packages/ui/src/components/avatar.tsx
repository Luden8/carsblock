import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn";

const avatarStyles = cva("inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold uppercase", {
  variants: {
    tone: {
      neutral: "bg-surface-2 text-muted",
      info: "bg-info-bg text-info-fg",
      violet: "bg-violet-bg text-violet-fg",
      warning: "bg-warning-bg text-warning-fg",
      success: "bg-success-bg text-success-fg",
    },
    size: { md: "size-9 text-sm", lg: "size-11 text-base" },
  },
  defaultVariants: { tone: "neutral", size: "md" },
});

export type AvatarTone = NonNullable<VariantProps<typeof avatarStyles>["tone"]>;

/** Первые буквы первых двух слов имени. Имя всегда пишется рядом, поэтому для скринридера аватар пуст. */
export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "")
    .join("");
}

export function Avatar({ name, tone, size, className }: { name: string; className?: string } & VariantProps<typeof avatarStyles>) {
  return (
    <span aria-hidden className={cn(avatarStyles({ tone, size }), className)}>
      {initials(name)}
    </span>
  );
}
