import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button, LogOut } from "@carsblock/ui";
import { AppShell } from "./app-shell";

const owner = {
  user: { id: "1", name: "Айбек" },
  company: { id: "c", name: "Демо Логистик" },
  role: "owner" as const,
  permissions: [
    "orders:read-all",
    "orders:create",
    "prices:read",
    "orders:assign",
    "orders:status",
    "orders:cancel",
    "budget:manage",
    "members:manage",
  ] as const,
};

const meta = {
  title: "Widgets/AppShell",
  component: AppShell,
  parameters: { layout: "fullscreen", nextjs: { navigation: { pathname: "/orders" } } },
  args: {
    me: { ...owner, permissions: [...owner.permissions] },
    children: <p>Содержимое страницы</p>,
    languageSwitcher: <span className="text-sm">RU · KG · EN</span>,
    logout: (
      <Button variant="ghost" aria-label="Выйти" className="w-11 px-0">
        <LogOut aria-hidden className="size-5" />
      </Button>
    ),
  },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Mobile: Story = {};
export const Desktop: Story = { globals: { viewport: { value: "desktop", isRotated: false } } };
export const Driver: Story = {
  args: { me: { ...owner, user: { id: "2", name: "Нурлан" }, role: "driver", permissions: [] } },
};
