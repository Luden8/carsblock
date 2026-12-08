import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import { LoginForm } from "./login-form";

const meta = { title: "Features/LoginForm", component: LoginForm, args: { action: async (state) => state } } satisfies Meta<
  typeof LoginForm
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WrongPassword: Story = {
  args: { initialState: { errorCode: "bad_credentials", login: "owner@demo.test" } },
};
export const Demo: Story = {
  args: {
    demoAccounts: [
      { role: "owner", name: "Айбек", login: "owner@demo.test", password: "demo-password" },
      { role: "logist", name: "Гульнара", login: "logist@demo.test", password: "demo-password" },
      { role: "driver", name: "Нурлан", login: "+996555000001", password: "demo-password" },
    ],
  },
};
export const PasswordShown: Story = {
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByLabelText("Пароль", { exact: true });
    await userEvent.type(field, "secret-123");
    await userEvent.click(canvas.getByRole("button", { name: "Показать пароль" }));
    await expect(field).toHaveAttribute("type", "text");
  },
};
