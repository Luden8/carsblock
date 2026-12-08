import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { orderFixtures } from "./order.fixtures";
import { OrderList } from "./order-list";

const meta = { title: "Entities/OrderList", component: OrderList, args: { orders: orderFixtures } } satisfies Meta<
  typeof OrderList
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Mobile: Story = {};
export const Desktop: Story = { globals: { viewport: { value: "desktop", isRotated: false } } };
export const WithoutPrices: Story = {
  args: { orders: orderFixtures.map((order) => ({ ...order, price: undefined })) },
};
