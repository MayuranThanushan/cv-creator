import { useCV } from "../../store/cvStore";
import { AutoTextarea, Field } from "../ui/Field";
import { SectionHeader, Tip } from "./SectionHeader";

export function SummaryEditor() {
  const summary = useCV((s) => s.data.summary);
  const set = useCV((s) => s.set);
  const n = summary.trim().length;
  const tone = n === 0 ? "text-slate-400" : n < 200 ? "text-amber-600" : n <= 600 ? "text-emerald-600" : "text-rose-600";
  const note = n === 0 ? "Aim for 2–4 sentences" : n < 200 ? "A little short" : n <= 600 ? "Great length" : "Too long: trim it";

  return (
    <div>
      <SectionHeader title="Professional summary" description="A short pitch at the top of your CV. It's the first thing a recruiter reads." />
      <Field
        label="Summary"
        htmlFor="summary"
        trailing={
          <span className={`text-xs font-medium tabular-nums ${tone}`}>
            {n} chars · {note}
          </span>
        }
      >
        <AutoTextarea
          id="summary"
          minRows={6}
          value={summary}
          placeholder="Frontend engineer with 7+ years building fast, accessible web apps in React and TypeScript. Led migrations that cut load times by 40%…"
          onChange={(e) => set((d) => void (d.summary = e.target.value))}
        />
      </Field>
      <Tip>
        <strong className="font-semibold">Formula that works:</strong> who you are (title + years) → what you're great at (2–3 keywords from the
        job ad) → one proof point with a number. Skip "hard-working team player" and show it instead.
      </Tip>
    </div>
  );
}
