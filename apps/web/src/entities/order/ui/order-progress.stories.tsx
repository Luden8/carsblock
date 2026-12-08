import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { OrderProgress } from "./order-progress";

const meta = { title: "Entities/OrderProgress", component: OrderProgress } satisfies Meta<typeof OrderProgress>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Assigned: Story = { args: { status: "assigned" } };
export const Delivered: Story = { args: { status: "delivered" } };
export const Cancelled: Story = { args: { status: "cancelled" } };
