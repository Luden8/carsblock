import { cn } from "../lib/cn";

/** Знак: машина на платформе. Цвета фирменные и не меняются с темой. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={cn("size-8 shrink-0", className)}>
      <rect width="64" height="64" rx="15" fill="#c7f94a" />
      <path
        fill="#0e1113"
        d="M11 35.5c0-3.4 1.8-5.6 5-6.3l4.6-1 5.2-7.7c1.2-1.7 2.9-2.5 5-2.5h8.4c2.2 0 3.9.8 5.2 2.5l5.3 7.2c3.4.7 5.3 2.9 5.3 6.4V40a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z"
      />
      <path
        fill="#c7f94a"
        d="M25.5 28.5l3.9-5.8c.5-.7 1.1-1 2-1h2.4v6.8zm11.5-6.8h2.4c.9 0 1.6.3 2.1 1l4.3 5.8H37z"
      />
      <g fill="#0e1113" stroke="#c7f94a" strokeWidth="3">
        <circle cx="21" cy="41" r="6" />
        <circle cx="44" cy="41" r="6" />
      </g>
      <rect x="9" y="50" width="46" height="5" rx="2.5" fill="#0e1113" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-lg font-extrabold tracking-tight", className)}>
      <LogoMark />
      <span dir="ltr">
        Cars<span className="text-accent">Block</span>
      </span>
    </span>
  );
}
