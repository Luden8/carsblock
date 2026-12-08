import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { orderFixtures } from "@/entities/order";
import { OrderBoard } from "./order-board";

const meta = {
  title: "Widgets/OrderBoard",
  component: OrderBoard,
  args: { orders: orderFixtures, canCreate: true },
} satisfies Meta<typeof OrderBoard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Filled: Story = {};
export const Empty: Story = { args: { orders: [] } };
export const NothingFound: Story = { args: { status: "delivered" } };
export const DriverEmpty: Story = { args: { orders: [], canCreate: false, own: true } };
export const DarkRtl: Story = { globals: { theme: "dark", dir: "rtl" } };
