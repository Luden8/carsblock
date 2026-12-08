import type { Meta, StoryObj } from "@storybook/nextjs-vite";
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
      { role: "owner", login: "owner@demo.test", password: "demo-password" },
      { role: "logist", login: "logist@demo.test", password: "demo-password" },
      { role: "driver", login: "+996555000001", password: "demo-password" },
    ],
  },
};
