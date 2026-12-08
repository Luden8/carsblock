import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AtSign, Lock } from "./icons";
import { SelectField, TextField } from "./field";
import { PasswordField } from "./password-field";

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
export const WithIcon: Story = { args: { label: "Телефон или email", icon: <AtSign /> } };
export const Password: Story = {
  render: () => <PasswordField label="Пароль" icon={<Lock />} showLabel="Показать пароль" hideLabel="Скрыть пароль" />,
};
