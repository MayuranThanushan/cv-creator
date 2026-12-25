import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, Eye, EyeOff, GripVertical } from "lucide-react";
import type { FontId, SectionKey, TemplateId } from "../../types/cv";
import { useCV } from "../../store/cvStore";
import { TEMPLATES } from "../../pdf/templateList";
import { SECTION_TITLES } from "../../lib/sections";
import { SectionHeader } from "./SectionHeader";

const ACCENTS = ["#4f46e5", "#2563eb", "#0891b2", "#059669", "#475569", "#111827", "#b91c1c", "#9333ea"];
const FONTS: { id: FontId; label: string; sample: string; cls: string }[] = [
  { id: "Helvetica", label: "Sans", sample: "Aa", cls: "font-sans" },
  { id: "Times-Roman", label: "Serif", sample: "Aa", cls: "font-serif" },
  { id: "Courier", label: "Mono", sample: "Aa", cls: "font-mono" },
];

/** Tiny visual sketch of each template's layout. */
function Thumb({ id, accent }: { id: TemplateId; accent: string }) {
  const center = id === "classic" || id === "executive";
  const line = (w: string, c = "bg-slate-200") => <div className={`h-[3px] rounded-full ${c}`} style={{ width: w }} />;
  const heading = (
    <div className="mt-2.5 space-y-1">
      {id === "modern" ? (
        <div className="flex items-center gap-1">
          <div className="h-2 w-[2px]" style={{ background: accent }} />
          <div className="h-[3px] w-8 rounded-full" style={{ background: accent }} />
        </div>
      ) : (
        <div
          className="h-[3px] w-8 rounded-full"
          style={{ background: id === "minimal" ? "#94a3b8" : id === "executive" ? "#111827" : accent }}
        />
      )}
      {(id === "classic" || id === "compact" || id === "executive") && (
        <div className="h-px w-full" style={{ background: id === "classic" ? accent : id === "executive" ? "#111827" : "#e2e8f0" }} />
      )}
    </div>
  );
  const gap = id === "compact" ? "space-y-[3px]" : id === "minimal" ? "space-y-[6px]" : "space-y-1";
  return (
    <div className={`relative aspect-[1/1.3] w-full overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200 ${id === "minimal" ? "p-4" : "p-3"}`}>
      {id === "executive" && <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: accent }} />}
      <div className={`flex flex-col ${center ? "items-center" : "items-start"} gap-1`}>
        <div className="h-[5px] w-16 rounded-full" style={{ background: id === "modern" ? accent : "#1e293b" }} />
        {line("40%")}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i}>
          {heading}
          <div className={`mt-1.5 ${gap}`}>
            {line("90%")}
            {line("75%")}
            {line("82%")}
          </div>
        </div>
      ))}
    </div>
  );
}

function SortableSection({ k, hidden, onToggle }: { k: SectionKey; hidden: boolean; onToggle: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: k });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 rounded-xl bg-white py-1.5 pl-1.5 pr-2 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 ${isDragging ? "relative z-10 shadow-xl" : ""}`}
    >
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${SECTION_TITLES[k]}`}
        className="cursor-grab touch-none rounded-lg p-1.5 text-slate-300 hover:bg-slate-100 hover:text-slate-500 dark:text-slate-600 dark:hover:bg-slate-800"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <span className={`flex-1 text-sm font-medium ${hidden ? "text-slate-400 line-through" : ""}`}>{SECTION_TITLES[k]}</span>
      <button
        onClick={onToggle}
        aria-label={hidden ? `Show ${SECTION_TITLES[k]}` : `Hide ${SECTION_TITLES[k]}`}
        aria-pressed={!hidden}
        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </li>
  );
}

export function DesignEditor() {
  const s = useCV((st) => st.data.settings);
  const set = useCV((st) => st.set);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    set((d) => {
      const o = d.settings.sectionOrder;
      d.settings.sectionOrder = arrayMove(o, o.indexOf(e.active.id as SectionKey), o.indexOf(e.over!.id as SectionKey));
    });
  };

  return (
    <div>
      <SectionHeader title="Design" description="Every template is single-column, real text, and ATS-tested. Pick the one that suits you." />

      <h3 className="mb-3 text-sm font-semibold">Template</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TEMPLATES.map((t) => {
          const active = s.template === t.id;
          return (
            <button
              key={t.id}
              onClick={() => set((d) => void (d.settings.template = t.id))}
              aria-pressed={active}
              className={`group relative cursor-pointer rounded-2xl p-2 text-left transition ${
                active ? "bg-indigo-50 ring-2 ring-indigo-500 dark:bg-indigo-500/10" : "ring-1 ring-slate-200 hover:ring-slate-300 dark:ring-slate-800 dark:hover:ring-slate-700"
              }`}
            >
              <Thumb id={t.id} accent={s.accent} />
              <div className="px-1 pb-0.5 pt-2">
                <p className="text-[13px] font-semibold">{t.name}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">{t.description}</p>
              </div>
              {active && (
                <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-indigo-600 text-white shadow">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-semibold">Accent colour</h3>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENTS.map((c) => (
              <button
                key={c}
                aria-label={`Accent ${c}`}
                aria-pressed={s.accent === c}
                onClick={() => set((d) => void (d.settings.accent = c))}
                className={`grid h-8 w-8 cursor-pointer place-items-center rounded-full transition hover:scale-110 ${s.accent === c ? "ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-950" : ""}`}
                style={{ background: c, ["--tw-ring-color" as string]: c }}
              >
                {s.accent === c && <Check className="h-4 w-4 text-white" />}
              </button>
            ))}
            <label
              className="relative grid h-8 w-8 cursor-pointer place-items-center overflow-hidden rounded-full ring-1 ring-slate-300 dark:ring-slate-700"
              title="Custom colour"
              style={{ background: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" }}
            >
              <input
                type="color"
                aria-label="Custom accent colour"
                value={s.accent}
                onChange={(e) => set((d) => void (d.settings.accent = e.target.value))}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
          </div>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Font</h3>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Font">
            {FONTS.map((f) => (
              <button
                key={f.id}
                role="radio"
                aria-checked={s.font === f.id}
                onClick={() => set((d) => void (d.settings.font = f.id))}
                className={`cursor-pointer rounded-xl py-2 text-center transition ${
                  s.font === f.id ? "bg-indigo-50 ring-2 ring-indigo-500 dark:bg-indigo-500/10" : "ring-1 ring-slate-200 hover:ring-slate-300 dark:ring-slate-800"
                }`}
              >
                <span className={`block text-lg font-semibold ${f.cls}`}>{f.sample}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{f.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-semibold">Section order</h3>
        <p className="mb-3 mt-0.5 text-xs text-slate-500 dark:text-slate-400">Drag to reorder. Hide sections you don't need. Empty sections are skipped automatically.</p>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={s.sectionOrder} strategy={verticalListSortingStrategy}>
            <ul className="space-y-2">
              {s.sectionOrder.map((k) => (
                <SortableSection
                  key={k}
                  k={k}
                  hidden={s.hidden.includes(k)}
                  onToggle={() =>
                    set((d) => {
                      const h = d.settings.hidden;
                      d.settings.hidden = h.includes(k) ? h.filter((x) => x !== k) : [...h, k];
                    })
                  }
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}
