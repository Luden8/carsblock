import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RoleForm } from "./role-form";

const permissions = ["orders:read-all", "orders:create", "prices:read", "orders:assign"] as const;

const meta = {
  title: "Features/RoleForm",
  component: RoleForm,
  args: {
    action: async () => ({ saved: true }),
    permissions: [...permissions],
    settings: { role: "driver", editable: true, permissions: ["prices:read"] },
  },
} satisfies Meta<typeof RoleForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Editable: Story = {};
export const Owner: Story = { args: { settings: { role: "owner", editable: false, permissions: [...permissions] } } };
