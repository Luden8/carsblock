import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MemberActions } from "./member-actions";

const member = { id: "1", name: "Нурлан", login: "+996555000001", role: "driver" as const, active: true, pending: false };

const meta = {
  title: "Features/MemberActions",
  component: MemberActions,
  args: { member, action: async () => ({}) },
} satisfies Meta<typeof MemberActions>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = {};
export const Disabled: Story = { args: { member: { ...member, active: false } } };
