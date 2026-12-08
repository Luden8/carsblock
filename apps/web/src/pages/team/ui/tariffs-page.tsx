import { EmptyState, PageHeader } from "@carsblock/ui";
import { getTranslations } from "next-intl/server";
import {
  deleteTariffAction,
  NewTariffForm,
  RatesForm,
  saveRatesAction,
  saveTariffAction,
  TariffCard,
} from "@/features/edit-tariffs";
import { getTariffs, requireSession } from "@/shared/api";
import { countryCodes } from "@/shared/config";
import { TeamTabs } from "./team-tabs";

export async function TariffsPage() {
  await requireSession("members:manage");
  const [{ items, rates, defaultRates }, t, countryNames] = await Promise.all([
    getTariffs(),
    getTranslations("tariffs"),
    getTranslations("countries"),
  ]);
  const name = (code: string) => {
    const known = countryCodes.find((item) => item === code);
    return known ? countryNames(known) : code;
  };
  const countries = countryCodes
    .map((code) => ({ code, name: countryNames(code) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <TeamTabs current="tariffs" />
      {items.length > 0 ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {items.map((tariff) => (
            <TariffCard
              key={`${tariff.from}-${tariff.to}-${tariff.name}-${JSON.stringify(tariff.lines)}`}
              tariff={tariff}
              title={[`${name(tariff.from)} → ${name(tariff.to)}`, tariff.name].filter(Boolean).join(" · ")}
              save={saveTariffAction}
              remove={deleteTariffAction.bind(null, tariff.from, tariff.to, tariff.name)}
            />
          ))}
        </div>
      ) : (
        <EmptyState title={t("emptyTitle")} description={t("emptyDescription")} />
      )}
      <NewTariffForm countries={countries} action={saveTariffAction} />
      <RatesForm rates={rates} defaults={defaultRates} action={saveRatesAction} />
    </>
  );
}
