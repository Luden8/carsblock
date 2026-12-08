import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CheckboxField } from "./checkbox-field";

const meta = { title: "UI/CheckboxField", component: CheckboxField, args: { label: "Видеть цены" } } satisfies Meta<
  typeof CheckboxField
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};
export const OnWithHint: Story = { args: { defaultChecked: true, hint: "Стоимость в списке и в карточке" } };
export const Disabled: Story = { args: { disabled: true, defaultChecked: true } };
