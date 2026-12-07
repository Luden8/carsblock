import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppShell } from "./app-shell";

const meta = {
  title: "Widgets/AppShell",
  component: AppShell,
  parameters: { layout: "fullscreen", nextjs: { navigation: { pathname: "/orders" } } },
  args: { children: <p>Содержимое страницы</p>, languageSwitcher: <span className="text-sm">RU · KG · EN</span> },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Mobile: Story = {};
export const Desktop: Story = { globals: { viewport: { value: "desktop", isRotated: false } } };
