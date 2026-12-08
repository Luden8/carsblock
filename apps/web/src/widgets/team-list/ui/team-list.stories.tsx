import { Button } from "@carsblock/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TeamList } from "./team-list";

const meta = {
  title: "Widgets/TeamList",
  component: TeamList,
  args: {
    selfId: "1",
    actions: () => (
      <Button variant="secondary" className="self-start">
        Действия
      </Button>
    ),
    members: [
      { id: "1", name: "Айбек", login: "owner@demo.test", role: "owner", active: true, pending: false },
      { id: "2", name: "Нурлан", login: "+996555000001", role: "driver", active: true, pending: true },
      { id: "3", name: "Гульнара", login: "logist@demo.test", role: "logist", active: false, pending: false },
    ],
  },
} satisfies Meta<typeof TeamList>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Filled: Story = {};
