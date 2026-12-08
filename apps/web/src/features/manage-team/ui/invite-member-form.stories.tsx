import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { InviteMemberForm } from "./invite-member-form";

const meta = {
  title: "Features/InviteMemberForm",
  component: InviteMemberForm,
  args: { action: async (state) => state },
} satisfies Meta<typeof InviteMemberForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Invited: Story = { args: { initialState: { inviteToken: "example-token" } } };
export const LoginTaken: Story = {
  args: { initialState: { errorCode: "validation", fields: { login: "taken" } } },
};
