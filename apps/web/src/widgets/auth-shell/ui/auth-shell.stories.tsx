import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AuthShell } from "./auth-shell";

const meta = {
  title: "Widgets/AuthShell",
  component: AuthShell,
  parameters: { layout: "fullscreen" },
  args: { children: <p>Форма входа</p>, languageSwitcher: <span className="text-sm">RU · KG · EN</span> },
} satisfies Meta<typeof AuthShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Mobile: Story = {};
export const Desktop: Story = { globals: { viewport: { value: "desktop", isRotated: false } } };
