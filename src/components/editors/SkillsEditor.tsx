import { Plus, Trash2 } from "lucide-react";
import { useCV } from "../../store/cvStore";
import { changeWithUndo } from "../../store/undo";
import { newSkillGroup } from "../../lib/normalize";
import { Button } from "../ui/Button";
import { inputCls } from "../ui/Field";
import { ChipInput } from "./ChipInput";
import { SectionHeader, Tip } from "./SectionHeader";

const PRESETS = ["Languages", "Frameworks", "Tools", "Soft skills"];

export function SkillsEditor() {
  const groups = useCV((s) => s.data.skills);
  const set = useCV((s) => s.set);
  const patch = (id: string, fn: (g: (typeof groups)[number]) => void) =>
    set((d) => {
      const g = d.skills.find((x) => x.id === id);
      if (g) fn(g);
    });
  const unused = PRESETS.filter((p) => !groups.some((g) => g.name.toLowerCase() === p.toLowerCase()));
  const total = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div>
      <SectionHeader
        title="Skills"
        description="Keywords ATS scan for. Copy the exact wording from the job ad where it's true for you."
        action={<span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">{total} skills</span>}
      />
      <div className="space-y-4">
        {groups.map((g) => (
          <div key={g.id} className="animate-fade-in rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <div className="mb-3 flex items-center gap-2">
              <input
                aria-label="Group name"
                className={`${inputCls} !py-1.5 font-medium`}
                placeholder="Group name (optional), e.g. Languages"
                value={g.name}
                onChange={(e) => patch(g.id, (x) => void (x.name = e.target.value))}
              />
              <button
                aria-label="Delete group"
                onClick={() => changeWithUndo("Skill group deleted", (d) => void (d.skills = d.skills.filter((x) => x.id !== g.id)))}
                className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <ChipInput ariaLabel={`${g.name || "Skills"} items`} value={g.items} onChange={(v) => patch(g.id, (x) => void (x.items = v))} />
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {groups.length === 0 ? (
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => set((d) => void d.skills.push(newSkillGroup({ name: "Skills" })))}>
            Add skills
          </Button>
        ) : null}
        {unused.map((p) => (
          <button
            key={p}
            onClick={() => set((d) => void d.skills.push(newSkillGroup({ name: p })))}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium text-slate-600 ring-1 ring-dashed ring-slate-300 transition hover:text-indigo-600 hover:ring-indigo-300 dark:text-slate-400 dark:ring-slate-700"
          >
            <Plus className="h-3.5 w-3.5" /> {p}
          </button>
        ))}
      </div>
      <Tip>
        Groups are optional. One plain list works fine with ATS. Paste a comma-separated list and it'll be split for you.
      </Tip>
    </div>
  );
}
