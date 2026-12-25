import { AlertCircle, AlertTriangle, ArrowRight, CheckCircle2, Lightbulb } from "lucide-react";
import { useCV } from "../../store/cvStore";
import { checkATS, type Level } from "../../lib/ats";
import { SectionHeader, Tip } from "../editors/SectionHeader";

const LEVEL: Record<Level, { icon: typeof AlertCircle; cls: string; label: string }> = {
  error: { icon: AlertCircle, cls: "text-rose-500", label: "Must fix" },
  warn: { icon: AlertTriangle, cls: "text-amber-500", label: "Should fix" },
  tip: { icon: Lightbulb, cls: "text-indigo-500", label: "Nice to have" },
};

function Ring({ score }: { score: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = score >= 80 ? "#10b981" : score >= 50 ? "#f59e0b" : "#f43f5e";
  const label = score >= 80 ? "Excellent" : score >= 65 ? "Good" : score >= 50 ? "Needs work" : "Getting started";
  return (
    <div className="relative grid h-36 w-36 shrink-0 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-slate-100 dark:stroke-slate-800" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="text-center">
        <div className="text-4xl font-bold tabular-nums tracking-tight">{score}</div>
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      </div>
    </div>
  );
}

export function AtsPanel() {
  const data = useCV((s) => s.data);
  const setActive = useCV((s) => s.setActiveSection);
  const { score, issues } = checkATS(data);
  const counts = (["error", "warn", "tip"] as Level[]).map((l) => [l, issues.filter((i) => i.level === l).length] as const);

  return (
    <div>
      <SectionHeader title="ATS check" description="How well an applicant tracking system can read and rank your CV. Checked live, on your device." />
      <div className="flex flex-col items-center gap-6 rounded-3xl bg-white p-6 ring-1 ring-slate-200 sm:flex-row dark:bg-slate-900 dark:ring-slate-800">
        <Ring score={score} />
        <div className="flex-1 space-y-2 text-center sm:text-left">
          <p className="text-base font-semibold">
            {issues.length === 0 ? "Nothing to fix. Your CV is in great shape." : `${issues.length} suggestion${issues.length === 1 ? "" : "s"} to improve your score`}
          </p>
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            {counts.map(([l, n]) => {
              const L = LEVEL[l];
              return (
                <span key={l} className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                  <L.icon className={`h-3.5 w-3.5 ${L.cls}`} /> {n} {L.label.toLowerCase()}
                </span>
              );
            })}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">All templates already use ATS-safe layout: single column, real text, standard headings.</p>
        </div>
      </div>

      <ul className="mt-6 space-y-2">
        {issues.length === 0 && (
          <li className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-200 dark:ring-emerald-500/20">
            <CheckCircle2 className="h-5 w-5" /> Download it and start applying!
          </li>
        )}
        {issues.map((i) => {
          const L = LEVEL[i.level];
          return (
            <li key={i.id}>
              <button
                onClick={() => setActive(i.section)}
                className="group flex w-full cursor-pointer items-start gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-slate-200 transition hover:ring-indigo-300 dark:bg-slate-900 dark:ring-slate-800 dark:hover:ring-indigo-500/40"
              >
                <L.icon className={`mt-0.5 h-5 w-5 shrink-0 ${L.cls}`} />
                <span className="flex-1">
                  <span className="block text-sm text-slate-800 dark:text-slate-200">{i.message}</span>
                  <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                    {L.label} · {i.section.charAt(0).toUpperCase() + i.section.slice(1)}
                  </span>
                </span>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
              </button>
            </li>
          );
        })}
      </ul>
      <Tip>
        <strong className="font-semibold">Biggest win:</strong> tailor each application. Paste the job ad next to this window and make sure its key
        skills and job title appear naturally in your summary, skills and bullets.
      </Tip>
    </div>
  );
}
