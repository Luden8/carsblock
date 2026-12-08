import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AssignDriverForm } from "./assign-driver-form";

const meta = {
  title: "Features/AssignDriverForm",
  component: AssignDriverForm,
  args: { action: async () => ({}), drivers: [{ id: "1", name: "Нурлан" }, { id: "2", name: "Эрлан" }] },
} satisfies Meta<typeof AssignDriverForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Unassigned: Story = {};
export const Assigned: Story = { args: { current: "2" } };
export const NoDrivers: Story = { args: { drivers: [] } };
