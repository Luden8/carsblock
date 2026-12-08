import type { Budget } from "@carsblock/contracts";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { BudgetCard } from "./budget-card";

const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" as const });

const budget: Budget = {
  saved: true,
  options: [],
  route: { from: "AE", to: "KG" },
  vehicle: { value: usd(2_000_000), engineCc: 2500, year: 2018 },
  lines: [
    { kind: "freight", title: "Перевозка автовозом", amount: usd(90_000), byClient: false },
    { kind: "border", title: "Пограничные переходы", amount: usd(12_000), byClient: false },
    { kind: "customs", title: "Брокер и СВХ", amount: { amountMinor: 2_500_000, currency: "KGS" }, byClient: true },
  ],
  dutyByUs: false,
  forecast: {
    price: usd(300_000),
    costs: usd(102_000),
    clientExtra: usd(1_378_900),
    margin: usd(198_000),
    duty: { status: "calculated", amount: { amountMinor: 1_250_000, currency: "EUR" }, rule: { age: "over_5", centsPerCc: 500 } },
    warnings: ["fees_not_included"],
  },
};

const meta = {
  title: "Features/BudgetCard",
  component: BudgetCard,
  args: { budget, action: async () => ({ saved: true }) },
} satisfies Meta<typeof BudgetCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Calculated: Story = {};
export const Loss: Story = { args: { budget: { ...budget, forecast: { ...budget.forecast, margin: usd(-15_000) } } } };
export const NothingKnown: Story = {
  args: {
    budget: {
      ...budget,
      saved: false,
      route: {},
      vehicle: {},
      lines: [],
      forecast: {
        ...budget.forecast,
        costs: usd(0),
        clientExtra: usd(0),
        margin: usd(300_000),
        duty: { status: "unavailable" },
        warnings: ["unknown_route"],
      },
    },
  },
};
export const Editing: Story = { args: { initiallyEditing: true } };
