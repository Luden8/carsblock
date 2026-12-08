import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Badge } from "./badge";

const meta = { title: "UI/Badge", component: Badge } satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Tones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge>neutral</Badge>
      <Badge tone="info">info</Badge>
      <Badge tone="solid">solid</Badge>
      <Badge tone="outline">outline</Badge>
      <Badge tone="plain">plain</Badge>
      <Badge tone="warning">warning</Badge>
      <Badge tone="success">success</Badge>
      <Badge tone="danger">danger</Badge>
    </div>
  ),
};
