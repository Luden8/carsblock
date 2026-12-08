import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { ComboboxField } from "./combobox-field";

const cities = [
  { id: "1528675", label: "Бишкек", description: "Киргизия" },
  { id: "1527534", label: "Ош", description: "Киргизия" },
];

const meta = {
  title: "UI/ComboboxField",
  component: ComboboxField,
  args: {
    label: "Куда",
    name: "destination",
    idName: "destinationPlaceId",
    statusText: { count: (count) => `Вариантов: ${count}`, empty: "Нет вариантов, сохраним как написано" },
    loadOptions: async (query) => cities.filter((city) => city.label.toLowerCase().startsWith(query.toLowerCase())),
  },
  decorators: [
    (Story) => (
      <div className="min-h-64">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ComboboxField>;
export default meta;
type Story = StoryObj<typeof meta>;

const hiddenId = (root: HTMLElement) => root.querySelector<HTMLInputElement>('input[type="hidden"]')!;

export const Empty: Story = {};

export const PickWithKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("combobox"), "биш");
    await canvas.findByRole("option", { name: /Бишкек/ });
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(canvas.getByRole("combobox")).toHaveValue("Бишкек");
    await expect(hiddenId(canvasElement)).toHaveValue("1528675");
  },
};

export const ListOpen: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("combobox"), "ош");
    await expect(await canvas.findByRole("option", { name: /Ош/ })).toBeVisible();
  },
};

export const FreeTextIsKept: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("combobox"), "Село Дальнее");
    await userEvent.tab();
    await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("как написано"));
    await expect(canvas.getByRole("combobox")).toHaveValue("Село Дальнее");
    await expect(hiddenId(canvasElement)).toHaveValue("");
  },
};

export const EditingDropsTheId: Story = {
  args: { defaultValue: "Бишкек", defaultId: "1528675" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("combobox"), "-2");
    await expect(hiddenId(canvasElement)).toHaveValue("");
  },
};
