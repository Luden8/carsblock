import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LanguageSwitcher } from "./language-switcher";

const meta = {
  title: "Features/LanguageSwitcher",
  component: LanguageSwitcher,
  args: { action: () => {} },
} satisfies Meta<typeof LanguageSwitcher>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Russian: Story = {};
export const Kyrgyz: Story = { globals: { locale: "ky" } };
