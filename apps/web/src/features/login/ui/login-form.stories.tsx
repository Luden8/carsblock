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
