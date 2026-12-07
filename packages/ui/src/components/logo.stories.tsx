import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Logo, LogoMark } from "./logo";

const meta = { title: "Brand/Logo", component: Logo } satisfies Meta<typeof Logo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Full: Story = {};
export const Dark: Story = { globals: { theme: "dark" } };
export const Mark: Story = {
  render: () => (
    <div className="flex items-end gap-4">
      <LogoMark className="size-32" />
      <LogoMark className="size-10" />
      <LogoMark className="size-4" />
    </div>
  ),
};
