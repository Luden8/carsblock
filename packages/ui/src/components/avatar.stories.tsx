import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Avatar } from "./avatar";

const meta = { title: "UI/Avatar", component: Avatar, args: { name: "Айбек Садыков" } } satisfies Meta<typeof Avatar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Large: Story = { args: { tone: "info", size: "lg" } };
export const OneWord: Story = { args: { name: "Нурлан", tone: "success" } };
