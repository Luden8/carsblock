import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MapBoard } from "./map-board";

const meta = {
  title: "Widgets/MapBoard",
  component: MapBoard,
  args: {
    // В историях плитки не грузим: тесты не должны ходить в чужой сервис.
    tileUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
    withoutPoints: 1,
    routes: [
      {
        id: "1",
        href: "#",
        title: "CB-00001",
        vehicle: "Lexus GX 470",
        direction: "Алматы → Ош",
        statusLabel: "В пути",
        status: "in_transit",
        from: { lat: 43.25, lon: 76.95 },
        to: { lat: 40.53, lon: 72.8 },
      },
    ],
  },
} satisfies Meta<typeof MapBoard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const OneRoute: Story = {};
export const Empty: Story = { args: { routes: [], withoutPoints: 0 } };
