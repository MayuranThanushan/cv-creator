import type { ReactNode } from "react";

export function SectionHeader({ title, description, action }: { title: string; description: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Tip({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 p-4 text-[13px] leading-relaxed text-indigo-900 ring-1 ring-indigo-100 dark:from-indigo-500/10 dark:to-violet-500/5 dark:text-indigo-200 dark:ring-indigo-500/20">
      {children}
    </div>
  );
}
