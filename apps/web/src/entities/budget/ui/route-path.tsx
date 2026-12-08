import type { BudgetLine } from "@carsblock/contracts";
import { useTranslations } from "next-intl";
import { countryCodes } from "@/shared/config";

/** Участки пути по порядку: «Паром · Иран → Автовоз · Казахстан». */
export function RoutePath({ lines }: { lines: BudgetLine[] }) {
  const t = useTranslations();
  const legs = lines.filter((line) => line.mode);
  if (legs.length === 0) return null;

  const country = (code?: string) => {
    const known = countryCodes.find((item) => item === code);
    return known ? t(`countries.${known}`) : code;
  };
  return (
    <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted">
      {legs.map((line, index) => (
        <li key={index} className="flex items-center gap-1.5">
          {index > 0 ? (
            <span aria-hidden className="rtl:rotate-180">
              →
            </span>
          ) : null}
          <span>{[t(`budget.modes.${line.mode!}`), country(line.country)].filter(Boolean).join(" · ")}</span>
        </li>
      ))}
    </ol>
  );
}
