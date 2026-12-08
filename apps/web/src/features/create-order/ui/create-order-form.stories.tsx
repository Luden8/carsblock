import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { CreateOrderForm } from "./create-order-form";

const meta = {
  title: "Features/CreateOrderForm",
  component: CreateOrderForm,
  args: { action: async (state) => state, loadPlaces: async () => [] },
} satisfies Meta<typeof CreateOrderForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WithErrors: Story = {
  args: {
    initialState: {
      fields: { clientName: "required", amount: "invalid" },
    },
  },
};

export const SubmitShowsServerError: Story = {
  args: { action: async () => ({ errorCode: "unavailable" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Создать заявку" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Сервис недоступен");
  },
};
