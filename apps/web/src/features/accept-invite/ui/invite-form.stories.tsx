import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { InviteForm } from "./invite-form";

const meta = { title: "Features/InviteForm", component: InviteForm, args: { action: async (state) => state } } satisfies Meta<
  typeof InviteForm
>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const ExpiredLink: Story = { args: { initialState: { errorCode: "invite_invalid" } } };
export const WeakPassword: Story = { args: { initialState: { weakPassword: true } } };
