import type { RouteOption } from "@carsblock/contracts";
import { Button } from "@carsblock/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RouteOptions } from "./route-options";

const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" as const });

const options: RouteOption[] = [
  {
    name: "Паром через Каспий",
    days: 15,
    costs: usd(157_000),
    clientExtra: usd(28_588),
    margin: usd(28_000),
    cheapest: true,
    fastest: false,
    selected: true,
    lines: [
      { kind: "transit", title: "Паром ОАЭ — Иран", amount: usd(25_000), byClient: false, mode: "ferry", country: "IR", days: 2 },
      { kind: "freight", title: "Перевозка автовозом", amount: usd(132_000), byClient: false, mode: "truck", country: "KZ", days: 13 },
    ],
  },
  {
    name: "Морем через Китай",
    days: 30,
    costs: usd(215_000),
    clientExtra: usd(0),
    margin: usd(-30_000),
    cheapest: false,
    fastest: false,
    selected: false,
    lines: [{ kind: "transit", title: "Контейнер", amount: usd(215_000), byClient: false, mode: "sea", country: "CN", days: 30 }],
  },
];

const meta = {
  title: "Entities/RouteOptions",
  component: RouteOptions,
  args: { options, hint: "Пошлина не учтена: она одинакова для всех вариантов." },
} satisfies Meta<typeof RouteOptions>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Compare: Story = {};
export const WithAction: Story = { args: { action: () => <Button variant="secondary">Взять в бюджет</Button> } };
export const WithoutPrice: Story = { args: { options: options.map((option) => ({ ...option, margin: undefined, selected: false })) } };
