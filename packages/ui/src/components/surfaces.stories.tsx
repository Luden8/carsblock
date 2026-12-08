import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./button";
import { Alert, Card, EmptyState, PageHeader, Skeleton } from "./surfaces";

const meta = { title: "UI/Surfaces" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <PageHeader title="Заявки" description="3 в работе" actions={<Button>Новая заявка</Button>} />
      <Card>Карточка</Card>
      <Alert>Не удалось сохранить заявку</Alert>
      <EmptyState title="Заявок пока нет" description="Создайте первую заявку на перевозку." />
      <Skeleton className="h-16" />
    </div>
  ),
};
