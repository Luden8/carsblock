import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StatusActions } from "./status-actions";

const meta = {
  title: "Features/StatusActions",
  component: StatusActions,
  args: { action: async () => ({}), allowed: ["assigned", "cancelled"] },
} satisfies Meta<typeof StatusActions>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NewOrder: Story = {};
export const InTransit: Story = { args: { allowed: ["delivered"] } };
