import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { NewTariffForm } from "./new-tariff-form";
import { RatesForm } from "./rates-form";
import { TariffCard } from "./tariff-card";

const save = async () => ({ saved: true });

const meta = {
  title: "Features/Tariffs",
  component: TariffCard,
  args: {
    title: "ОАЭ → Кыргызстан",
    save,
    remove: save,
    tariff: {
      from: "AE",
      to: "KG",
      name: "",
      lines: [
        { kind: "freight", title: "Перевозка автовозом", amount: { amountMinor: 90_000, currency: "USD" }, byClient: false },
        { kind: "customs", title: "Брокер и СВХ", amount: { amountMinor: 2_500_000, currency: "KGS" }, byClient: true },
      ],
    },
  },
} satisfies Meta<typeof TariffCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Card: Story = {};
export const New: Story = {
  render: () => (
    <NewTariffForm
      action={save}
      countries={[
        { code: "AE", name: "ОАЭ" },
        { code: "KG", name: "Кыргызстан" },
      ]}
    />
  ),
};
export const ExchangeRates: Story = {
  render: () => <RatesForm action={save} defaults rates={{ KGS: 1, USD: 87.45, EUR: 94.4679, KZT: 0.1912, RUB: 1.0549, AED: 23.81 }} />,
};
