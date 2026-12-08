import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MoneyField } from "./money-field";

const meta = {
  title: "UI/MoneyField",
  component: MoneyField,
  args: { label: "Сумма", currencies: ["USD", "KGS", "EUR"], currencyName: "currency", currencyLabel: "Валюта" },
} satisfies Meta<typeof MoneyField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { placeholder: "0" } };
export const Filled: Story = { args: { defaultValue: "25 000", defaultCurrency: "KGS" } };
export const Invalid: Story = { args: { defaultValue: "много", error: "Проверьте значение" } };
