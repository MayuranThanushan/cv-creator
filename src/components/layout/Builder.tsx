import { useEffect, useRef, type ComponentType } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Eye,
  FolderGit2,
  GraduationCap,
  Languages,
  Palette,
  PenLine,
  ScanSearch,
  Sparkles,
  User,
  Wrench,
} from "lucide-react";
import { useCV, type EditorSection } from "../../store/cvStore";
import { useUI } from "../../store/ui";
import { overallProgress, sectionStatus, type Status } from "../../lib/progress";
import { checkATS } from "../../lib/ats";
import { toSections } from "../../lib/sections";
import PdfPreview from "../preview/PdfPreview";
import { PersonalEditor } from "../editors/PersonalEditor";
import { SummaryEditor } from "../editors/SummaryEditor";
import { CertificationsEditor, EducationEditor, ExperienceEditor, LanguagesEditor, ProjectsEditor } from "../editors/ListEditors";
import { SkillsEditor } from "../editors/SkillsEditor";
import { DesignEditor } from "../editors/DesignEditor";
import { AtsPanel } from "../ats/AtsPanel";
import { Button } from "../ui/Button";

interface NavItem {
  id: EditorSection;
  label: string;
  icon: ComponentType<{ className?: string }>;
  editor: ComponentType;
}

const CONTENT: NavItem[] = [
  { id: "personal", label: "Personal", icon: User, editor: PersonalEditor },
  { id: "summary", label: "Summary", icon: PenLine, editor: SummaryEditor },
  { id: "experience", label: "Experience", icon: Briefcase, editor: ExperienceEditor },
  { id: "education", label: "Education", icon: GraduationCap, editor: EducationEditor },
  { id: "skills", label: "Skills", icon: Wrench, editor: SkillsEditor },
  { id: "projects", label: "Projects", icon: FolderGit2, editor: ProjectsEditor },
  { id: "certifications", label: "Certifications", icon: Award, editor: CertificationsEditor },
  { id: "languages", label: "Languages", icon: Languages, editor: LanguagesEditor },
];
const FINISH: NavItem[] = [
  { id: "design", label: "Design", icon: Palette, editor: DesignEditor },
  { id: "ats", label: "ATS check", icon: ScanSearch, editor: AtsPanel },
];
const ALL = [...CONTENT, ...FINISH];

const DOT: Record<Status, string> = {
  empty: "bg-slate-200 dark:bg-slate-700",
  partial: "bg-amber-400",
  done: "bg-emerald-500",
};

export function Builder() {
  const data = useCV((s) => s.data);
  const active = useCV((s) => s.activeSection);
  const setActive = useCV((s) => s.setActiveSection);
  const tab = useUI((s) => s.mobileTab);
  const setTab = useUI((s) => s.setMobileTab);
  const scroller = useRef<HTMLDivElement>(null);
  const progress = overallProgress(data);
  const ats = checkATS(data);

  const idx = Math.max(0, ALL.findIndex((n) => n.id === active));
  const current = ALL[idx];
  const Editor = current.editor;
  const prev = ALL[idx - 1];
  const next = ALL[idx + 1];

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    document.querySelector(`[data-nav="${active}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);

  const statusOf = (id: EditorSection): Status | null =>
    id === "design" || id === "ats" ? null : sectionStatus(data, id);

  const navBtn = (n: NavItem, mobile = false) => {
    const st = statusOf(n.id);
    const on = n.id === active;
    const badge = n.id === "ats" ? ats.score : null;
    return (
      <button
        key={n.id}
        data-nav={n.id}
        onClick={() => {
          setActive(n.id);
          setTab("edit");
        }}
        aria-current={on ? "step" : undefined}
        className={
          mobile
            ? `flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition ${
                on ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800"
              }`
            : `group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                on
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-slate-700"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100"
              }`
        }
      >
        <n.icon className={`h-4 w-4 shrink-0 ${on && !mobile ? "text-indigo-600 dark:text-indigo-400" : ""}`} />
        <span className={mobile ? "" : "flex-1"}>{n.label}</span>
        {st && <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[st]}`} aria-label={st} />}
        {badge !== null && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
              badge >= 80 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : badge >= 50 ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" : "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
            }`}
          >
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col lg:flex-row">
      {/* Desktop nav */}
      <aside className="scrollbar-thin hidden w-60 shrink-0 flex-col overflow-y-auto border-r border-slate-200/70 bg-slate-100/50 p-3 lg:flex dark:border-slate-800/70 dark:bg-slate-900/40">
        <div className="mb-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">CV completeness</span>
            <span className="text-sm font-bold tabular-nums">{progress}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-[width] duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Content</p>
        <nav className="space-y-0.5">{CONTENT.map((n) => navBtn(n))}</nav>
        <p className="mb-1.5 mt-5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Finish</p>
        <nav className="space-y-0.5">{FINISH.map((n) => navBtn(n))}</nav>
        <div className="mt-auto pt-6">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-4 text-white">
            <Sparkles className="h-5 w-5 opacity-80" />
            <p className="mt-2 text-sm font-semibold">Tailor for each job</p>
            <p className="mt-1 text-xs leading-relaxed text-indigo-100">Mirror keywords from the job ad in your title, summary and skills.</p>
          </div>
        </div>
      </aside>

      {/* Mobile nav */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-slate-200/70 bg-slate-50/80 px-4 py-2.5 lg:hidden dark:border-slate-800 dark:bg-slate-950/80">
        {ALL.map((n) => navBtn(n, true))}
      </div>

      {/* Editor */}
      <section
        ref={scroller}
        className={`scrollbar-thin min-w-0 flex-1 overflow-y-auto lg:max-w-[640px] lg:flex-none lg:basis-[560px] xl:basis-[640px] ${tab === "edit" ? "" : "hidden lg:block"}`}
      >
        <div key={current.id} className="mx-auto max-w-2xl animate-slide-up px-5 pb-32 pt-8 sm:px-8 lg:pb-12">
          <Editor />
          <div className="mt-10 flex items-center justify-between gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">
            {prev ? (
              <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setActive(prev.id)}>
                {prev.label}
              </Button>
            ) : (
              <span />
            )}
            {next && (
              <Button variant="primary" onClick={() => setActive(next.id)}>
                Next: {next.label} <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Preview */}
      <section
        aria-label="Live preview"
        className={`min-w-0 flex-1 border-l border-slate-200/70 bg-slate-200/50 dark:border-slate-800/70 dark:bg-slate-900/70 ${tab === "preview" ? "" : "hidden lg:block"}`}
      >
        <PdfPreview data={data} empty={!data.personal.name.trim() && toSections(data).length === 0} />
      </section>

      {/* Mobile edit/preview switch */}
      <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center lg:hidden">
        <div className="flex rounded-full bg-slate-900/90 p-1 text-sm font-medium text-white shadow-2xl backdrop-blur dark:bg-white/90 dark:text-slate-900">
          {(["edit", "preview"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              aria-pressed={tab === t}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 transition ${
                tab === t ? "bg-white text-slate-900 dark:bg-slate-900 dark:text-white" : "opacity-70"
              }`}
            >
              {t === "edit" ? <PenLine className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {t === "edit" ? "Edit" : "Preview"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
