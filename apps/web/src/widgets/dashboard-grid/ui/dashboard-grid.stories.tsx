import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { DashboardGrid } from "./dashboard-grid";

const meta = {
  title: "Widgets/DashboardGrid",
  component: DashboardGrid,
  args: {
    title: "Обзор",
    description: "Что происходит с перевозками",
    saved: null,
    save: async () => ({}),
    widgets: [
      { id: "summary", title: "Статусы", content: <p>12 заявок</p>, span: 3, bare: true },
      { id: "unassigned", title: "Ждут водителя", content: <p>3 заявки</p> },
      { id: "drivers", title: "Водители", content: <p>Нурлан — 2</p> },
    ],
  },
} satisfies Meta<typeof DashboardGrid>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Editing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Настроить" }));
    await userEvent.click(canvas.getByRole("button", { name: "Скрыть: Водители" }));
    await expect(canvas.getByRole("button", { name: "Показать: Водители" })).toBeVisible();
  },
};
export const AllHidden: Story = { args: { saved: [] } };
export const SaveFailed: Story = {
  args: { save: async () => ({ errorCode: "unavailable" as const }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Настроить" }));
    await userEvent.click(canvas.getByRole("button", { name: "Готово" }));
    await expect(await canvas.findByRole("alert")).toBeVisible();
  },
};
