import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ToggleChip } from "./toggle-chip";

const meta = { title: "UI/ToggleChip", component: ToggleChip, args: { label: "Платит клиент" } } satisfies Meta<typeof ToggleChip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};
export const On: Story = { args: { defaultChecked: true } };
