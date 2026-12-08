"use client";

import type { WidgetId } from "@carsblock/contracts";
import { Alert, Button, Card, cn, EyeOff, GripVertical, Plus, RotateCcw, Settings2 } from "@carsblock/ui";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTranslations } from "next-intl";
import { useState, useTransition, type ReactNode } from "react";
import type { ApiErrorCode } from "@/shared/config";
import { nearestEdge } from "../model/collision";
import { visibleWidgets } from "../model/layout";

export type DashboardWidget = {
  id: WidgetId;
  title: string;
  content: ReactNode;
  /** Сколько колонок из трёх занимает на широком экране. */
  span?: 1 | 2 | 3;
  /** Без своей подложки: содержимое само состоит из карточек. Рамка появляется при настройке. */
  bare?: boolean;
};

const spans = { 1: "", 2: "lg:col-span-2", 3: "lg:col-span-3" };

type Props = {
  /** Всё, что можно показать этому человеку, в порядке по умолчанию. */
  widgets: DashboardWidget[];
  saved: WidgetId[] | null;
  save: (widgets: WidgetId[]) => Promise<{ errorCode?: ApiErrorCode }>;
  title: string;
  description: string;
};

/** Мышь и палец указывают цель сами; с клавиатуры и в промежутках выбираем по углам. */
const collision: CollisionDetection = (args) => {
  const pointed = args.pointerCoordinates ? pointerWithin(args) : [];
  if (pointed.length > 0) return pointed;
  const id = nearestEdge(args.collisionRect, args.droppableRects);
  return id === undefined ? [] : [{ id }];
};

function Widget({ widget, editing, onHide }: { widget: DashboardWidget; editing: boolean; onHide: () => void }) {
  const t = useTranslations("dashboard");
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: widget.id,
    disabled: !editing,
  });
  const bare = widget.bare && !editing;
  const Box = bare ? "div" : Card;
  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("flex min-w-0", spans[widget.span ?? 1], isDragging && "relative z-10")}
    >
      <Box
        className={cn(
          "flex w-full min-w-0 flex-col gap-3",
          editing && "border border-dashed border-border-strong",
          isDragging && "shadow-lg",
        )}
      >
        <div className={cn("flex min-h-11 items-center gap-2", bare && "sr-only")}>
          {editing ? (
            // touch-none: иначе телефон прокручивает страницу вместо перетаскивания.
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              aria-label={t("move", { title: widget.title })}
              className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-control text-muted hover:bg-surface-2 active:cursor-grabbing"
            >
              <GripVertical aria-hidden className="size-5" />
            </button>
          ) : null}
          <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{widget.title}</h2>
          {editing ? (
            <Button variant="ghost" aria-label={t("hide", { title: widget.title })} onClick={onHide} className="w-11 shrink-0 px-0">
              <EyeOff aria-hidden className="size-5" />
            </Button>
          ) : null}
        </div>
        {/* Пока виджеты расставляют, ссылки и карта внутри не реагируют. */}
        <div inert={editing} className={cn("min-w-0", editing && "opacity-60")}>
          {widget.content}
        </div>
      </Box>
    </section>
  );
}

export function DashboardGrid({ widgets, saved, save, title, description }: Props) {
  const t = useTranslations();
  const available = widgets.map((widget) => widget.id);
  const [stored, setStored] = useState(saved);
  const [draft, setDraft] = useState<WidgetId[] | null>(null);
  const [errorCode, setErrorCode] = useState<ApiErrorCode>();
  const [pending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const editing = draft !== null;
  const shown = draft ?? visibleWidgets(available, stored);
  const byId = new Map(widgets.map((widget) => [widget.id, widget]));
  const hidden = widgets.filter((widget) => !shown.includes(widget.id));
  const name = (id: unknown) => byId.get(id as WidgetId)?.title ?? "";
  const place = (id: unknown) => shown.indexOf(id as WidgetId) + 1;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!draft || !over || active.id === over.id) return;
    setDraft(arrayMove(draft, draft.indexOf(active.id as WidgetId), draft.indexOf(over.id as WidgetId)));
  };

  const done = () =>
    startTransition(async () => {
      const result = await save(shown);
      setErrorCode(result.errorCode);
      if (result.errorCode) return;
      setStored(shown);
      setDraft(null);
    });

  const cancel = () => {
    setDraft(null);
    setErrorCode(undefined);
  };

  return (
    <>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted">{editing ? t("dashboard.editHint") : description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {editing ? (
            <>
              <Button onClick={done} disabled={pending}>
                {t("dashboard.done")}
              </Button>
              <Button variant="secondary" onClick={cancel} disabled={pending}>
                {t("form.cancel")}
              </Button>
              <Button variant="ghost" onClick={() => setDraft(available)} disabled={pending}>
                <RotateCcw aria-hidden className="size-4" />
                {t("dashboard.reset")}
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setDraft(shown)}>
              <Settings2 aria-hidden className="size-4" />
              {t("dashboard.arrange")}
            </Button>
          )}
        </div>
      </header>

      {errorCode ? <Alert>{t(`errors.api.${errorCode}`)}</Alert> : null}

      <DndContext
        id="dashboard"
        sensors={sensors}
        collisionDetection={collision}
        onDragEnd={onDragEnd}
        accessibility={{
          screenReaderInstructions: { draggable: t("dashboard.instructions") },
          announcements: {
            onDragStart: ({ active }) => t("dashboard.picked", { title: name(active.id) }),
            onDragOver: ({ active, over }) =>
              over ? t("dashboard.over", { title: name(active.id), position: place(over.id) }) : undefined,
            onDragEnd: ({ active, over }) =>
              t("dashboard.dropped", { title: name(active.id), position: place(over?.id ?? active.id) }),
            onDragCancel: ({ active }) => t("dashboard.returned", { title: name(active.id) }),
          },
        }}
      >
        <SortableContext items={shown} strategy={rectSortingStrategy}>
          <div className="grid gap-4 lg:grid-cols-3">
            {shown.map((id) => (
              <Widget
                key={id}
                widget={byId.get(id)!}
                editing={editing}
                onHide={() => setDraft(shown.filter((item) => item !== id))}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {shown.length === 0 && !editing ? <p className="text-sm text-muted">{t("dashboard.allHidden")}</p> : null}

      {editing && hidden.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">{t("dashboard.hidden")}</p>
          <div className="flex flex-wrap gap-2">
            {hidden.map((widget) => (
              <Button
                key={widget.id}
                variant="secondary"
                aria-label={t("dashboard.show", { title: widget.title })}
                onClick={() => setDraft([...shown, widget.id])}
              >
                <Plus aria-hidden className="size-4" />
                {widget.title}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
