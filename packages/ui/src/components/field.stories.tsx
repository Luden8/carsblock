import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SelectField, TextField } from "./field";

const meta = { title: "UI/Field", component: TextField, args: { label: "Клиент" } } satisfies Meta<typeof TextField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WithHint: Story = { args: { label: "VIN или номер кузова", hint: "Необязательно" } };
export const WithError: Story = { args: { error: "Укажите клиента" } };
export const Select: Story = {
  render: () => (
    <SelectField label="Валюта">
      <option>USD</option>
      <option>KGS</option>
    </SelectField>
  ),
};
