import { useState, type ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "../ui/Button";

interface Props<T extends { id: string }> {
  items: T[];
  onReorder: (items: T[]) => void;
  onAdd: () => string;
  onRemove: (id: string) => void;
  onDuplicate?: (id: string) => string;
  summary: (item: T) => { title: string; subtitle?: string };
  render: (item: T) => ReactNode;
  addLabel: string;
  empty: { icon: ReactNode; title: string; text: string };
}

/** Sortable, collapsible list of entry cards (jobs, schools, projects...). */
export function EntryList<T extends { id: string }>(p: Props<T>) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(p.items.length === 1 ? [p.items[0].id] : []));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = p.items.findIndex((i) => i.id === e.active.id);
    const to = p.items.findIndex((i) => i.id === e.over!.id);
    p.onReorder(arrayMove(p.items, from, to));
  };
  const add = () => {
    const id = p.onAdd();
    setOpen((s) => new Set(s).add(id));
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[data-entry="${id}"] input, [data-entry="${id}"] textarea`)?.focus());
  };

  if (!p.items.length) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white/50 px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-900/30">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
          {p.empty.icon}
        </div>
        <h3 className="mt-4 text-sm font-semibold">{p.empty.title}</h3>
        <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">{p.empty.text}</p>
        <Button variant="primary" className="mt-5" icon={<Plus className="h-4 w-4" />} onClick={add}>
          {p.addLabel}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={p.items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          {p.items.map((item) => (
            <Row
              key={item.id}
              id={item.id}
              open={open.has(item.id)}
              onToggle={() => toggle(item.id)}
              summary={p.summary(item)}
              onRemove={() => p.onRemove(item.id)}
              onDuplicate={
                p.onDuplicate
                  ? () => {
                      const nid = p.onDuplicate!(item.id);
                      setOpen((s) => new Set(s).add(nid));
                    }
                  : undefined
              }
            >
              {p.render(item)}
            </Row>
          ))}
        </SortableContext>
      </DndContext>
      <Button variant="outline" className="w-full" icon={<Plus className="h-4 w-4" />} onClick={add}>
        {p.addLabel}
      </Button>
    </div>
  );
}

function Row({
  id,
  open,
  onToggle,
  summary,
  onRemove,
  onDuplicate,
  children,
}: {
  id: string;
  open: boolean;
  onToggle: () => void;
  summary: { title: string; subtitle?: string };
  onRemove: () => void;
  onDuplicate?: () => void;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      data-entry={id}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group rounded-2xl bg-white ring-1 ring-slate-200 transition-shadow dark:bg-slate-900 dark:ring-slate-800 ${
        isDragging ? "relative z-10 shadow-2xl ring-indigo-300" : open ? "shadow-sm" : "hover:ring-slate-300 dark:hover:ring-slate-700"
      }`}
    >
      <div className="flex items-center gap-1 py-2 pl-1.5 pr-2">
        <button
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${summary.title}`}
          className="cursor-grab touch-none rounded-lg p-1.5 text-slate-300 hover:bg-slate-100 hover:text-slate-500 active:cursor-grabbing dark:text-slate-600 dark:hover:bg-slate-800"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-left"
        >
          <div className="min-w-0 flex-1">
            <p className={`truncate text-sm font-semibold ${summary.title ? "" : "text-slate-400 dark:text-slate-500"}`}>
              {summary.title || "Untitled"}
            </p>
            {summary.subtitle && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{summary.subtitle}</p>}
          </div>
          <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <div className="flex opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          {onDuplicate && (
            <button
              onClick={onDuplicate}
              aria-label="Duplicate"
              title="Duplicate"
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Copy className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={onRemove}
            aria-label="Delete"
            title="Delete"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      {open && <div className="animate-fade-in space-y-4 border-t border-slate-100 px-4 pb-4 pt-4 dark:border-slate-800">{children}</div>}
    </div>
  );
}
