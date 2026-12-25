import { Award, Briefcase, FolderGit2, GraduationCap, Languages as LanguagesIcon } from "lucide-react";
import type { CVData } from "../../types/cv";
import { useCV } from "../../store/cvStore";
import { changeWithUndo } from "../../store/undo";
import { newCert, newEducation, newExperience, newLanguage, newProject, uid } from "../../lib/normalize";
import { formatDate, formatRange } from "../../lib/sections";
import { AutoTextarea, Field, MonthYear, TextInput } from "../ui/Field";
import { BulletList } from "./BulletList";
import { EntryList } from "./EntryList";
import { SectionHeader, Tip } from "./SectionHeader";

type ListKey = "experience" | "education" | "projects" | "certifications" | "languages";
type Item<K extends ListKey> = CVData[K][number];

/** Typed helpers to edit one list in the store. */
function useList<K extends ListKey>(key: K, make: () => Item<K>, noun: string) {
  const items = useCV((s) => s.data[key]) as Item<K>[];
  const set = useCV((s) => s.set);
  const list = (d: CVData) => d[key] as Item<K>[];
  return {
    items,
    patch: (id: string, fn: (it: Item<K>) => void) =>
      set((d) => {
        const it = list(d).find((x) => x.id === id);
        if (it) fn(it);
      }),
    onReorder: (next: Item<K>[]) => set((d) => void ((d[key] as Item<K>[]) = next)),
    onAdd: () => {
      const it = make();
      set((d) => void list(d).push(it));
      return it.id;
    },
    onRemove: (id: string) =>
      changeWithUndo(`${noun} deleted`, (d) => void ((d[key] as Item<K>[]) = list(d).filter((x) => x.id !== id))),
    onDuplicate: (id: string) => {
      const nid = uid();
      set((d) => {
        const l = list(d);
        const i = l.findIndex((x) => x.id === id);
        if (i >= 0) l.splice(i + 1, 0, { ...structuredClone(l[i]), id: nid });
      });
      return nid;
    },
  };
}

export function ExperienceEditor() {
  const l = useList("experience", () => newExperience(), "Position");
  return (
    <div>
      <SectionHeader title="Work experience" description="Most recent first. Drag to reorder." />
      <EntryList
        {...l}
        addLabel="Add position"
        empty={{ icon: <Briefcase className="h-6 w-6" />, title: "No positions yet", text: "Add jobs, internships or freelance work. Even part-time roles count." }}
        summary={(e) => ({
          title: [e.role, e.company].filter(Boolean).join(" at "),
          subtitle: formatRange(e.start, e.end, e.current) || undefined,
        })}
        render={(e) => (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextInput label="Job title" placeholder="Frontend Developer" value={e.role} onChange={(ev) => l.patch(e.id, (x) => void (x.role = ev.target.value))} />
              <TextInput label="Company" placeholder="Acme Inc." value={e.company} onChange={(ev) => l.patch(e.id, (x) => void (x.company = ev.target.value))} />
              <Field label="Start date">
                <MonthYear label="Start date" value={e.start} onChange={(v) => l.patch(e.id, (x) => void (x.start = v))} />
              </Field>
              <Field
                label="End date"
                trailing={
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <input
                      type="checkbox"
                      className="h-3.5 w-3.5 cursor-pointer rounded accent-indigo-600"
                      checked={e.current}
                      onChange={(ev) => l.patch(e.id, (x) => void (x.current = ev.target.checked))}
                    />
                    I work here now
                  </label>
                }
              >
                <MonthYear label="End date" value={e.current ? "" : e.end} disabled={e.current} onChange={(v) => l.patch(e.id, (x) => void (x.end = v))} />
              </Field>
              <TextInput label="Location" placeholder="London, UK or Remote" wrapClass="sm:col-span-2" value={e.location} onChange={(ev) => l.patch(e.id, (x) => void (x.location = ev.target.value))} />
            </div>
            <BulletList value={e.bullets} onChange={(v) => l.patch(e.id, (x) => void (x.bullets = v))} />
          </>
        )}
      />
      <Tip>
        <strong className="font-semibold">Make bullets count:</strong> start with an action verb (Led, Built, Cut, Grew), then add a number.
        "Reduced page load by 40%" beats "Responsible for performance". 3–5 bullets per role is the sweet spot.
      </Tip>
    </div>
  );
}

export function EducationEditor() {
  const l = useList("education", () => newEducation(), "Education");
  return (
    <div>
      <SectionHeader title="Education" description="Degrees, diplomas and relevant courses." />
      <EntryList
        {...l}
        addLabel="Add education"
        empty={{ icon: <GraduationCap className="h-6 w-6" />, title: "No education yet", text: "Add your degree, college, bootcamp or school." }}
        summary={(e) => ({ title: [e.degree, e.institute].filter(Boolean).join(", "), subtitle: formatRange(e.start, e.end, false) || undefined })}
        render={(e) => (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput label="Degree / qualification" placeholder="BSc Computer Science" wrapClass="sm:col-span-2" value={e.degree} onChange={(ev) => l.patch(e.id, (x) => void (x.degree = ev.target.value))} />
            <TextInput label="School / university" placeholder="University of Leeds" value={e.institute} onChange={(ev) => l.patch(e.id, (x) => void (x.institute = ev.target.value))} />
            <TextInput label="Location" placeholder="Leeds, UK" value={e.location} onChange={(ev) => l.patch(e.id, (x) => void (x.location = ev.target.value))} />
            <Field label="Start date">
              <MonthYear label="Start date" value={e.start} onChange={(v) => l.patch(e.id, (x) => void (x.start = v))} />
            </Field>
            <Field label="End date (or expected)">
              <MonthYear label="End date" value={e.end} onChange={(v) => l.patch(e.id, (x) => void (x.end = v))} />
            </Field>
            <TextInput label="Grade" placeholder="First Class Honours / GPA 3.8" wrapClass="sm:col-span-2" value={e.grade} onChange={(ev) => l.patch(e.id, (x) => void (x.grade = ev.target.value))} />
            <Field label="Details (optional)" className="sm:col-span-2">
              <AutoTextarea minRows={2} placeholder="Relevant modules, thesis, awards…" value={e.details} onChange={(ev) => l.patch(e.id, (x) => void (x.details = ev.target.value))} />
            </Field>
          </div>
        )}
      />
    </div>
  );
}

export function ProjectsEditor() {
  const l = useList("projects", () => newProject(), "Project");
  return (
    <div>
      <SectionHeader title="Projects" description="Side projects, open source, or notable work. Great for showing skills in action." />
      <EntryList
        {...l}
        addLabel="Add project"
        empty={{ icon: <FolderGit2 className="h-6 w-6" />, title: "No projects yet", text: "Add one by hand, or import your best repositories from GitHub." }}
        summary={(p) => ({ title: p.name, subtitle: p.tech || undefined })}
        render={(p) => (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextInput label="Project name" placeholder="a11y-lint" value={p.name} onChange={(ev) => l.patch(p.id, (x) => void (x.name = ev.target.value))} />
              <TextInput label="Link" placeholder="github.com/you/project" inputMode="url" value={p.url} onChange={(ev) => l.patch(p.id, (x) => void (x.url = ev.target.value))} />
              <TextInput label="Tech used" placeholder="TypeScript, React, PostgreSQL" wrapClass="sm:col-span-2" value={p.tech} onChange={(ev) => l.patch(p.id, (x) => void (x.tech = ev.target.value))} />
              <Field label="Description" className="sm:col-span-2">
                <AutoTextarea minRows={2} placeholder="What it does and why it matters, in one or two sentences." value={p.description} onChange={(ev) => l.patch(p.id, (x) => void (x.description = ev.target.value))} />
              </Field>
            </div>
            <BulletList label="Highlights (optional)" placeholder="Reached 1,000 users in the first month" value={p.bullets} onChange={(v) => l.patch(p.id, (x) => void (x.bullets = v))} />
          </>
        )}
      />
    </div>
  );
}

export function CertificationsEditor() {
  const l = useList("certifications", () => newCert(), "Certification");
  return (
    <div>
      <SectionHeader title="Certifications" description="Professional certificates and licences." />
      <EntryList
        {...l}
        addLabel="Add certification"
        empty={{ icon: <Award className="h-6 w-6" />, title: "No certifications yet", text: "AWS, PMP, Google, Scrum, first aid: anything relevant to the role." }}
        summary={(c) => ({ title: c.name, subtitle: [c.issuer, formatDate(c.date)].filter(Boolean).join(" · ") || undefined })}
        render={(c) => (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput label="Name" placeholder="AWS Certified Cloud Practitioner" wrapClass="sm:col-span-2" value={c.name} onChange={(ev) => l.patch(c.id, (x) => void (x.name = ev.target.value))} />
            <TextInput label="Issuer" placeholder="Amazon Web Services" value={c.issuer} onChange={(ev) => l.patch(c.id, (x) => void (x.issuer = ev.target.value))} />
            <Field label="Date">
              <MonthYear label="Date" value={c.date} onChange={(v) => l.patch(c.id, (x) => void (x.date = v))} />
            </Field>
          </div>
        )}
      />
    </div>
  );
}

const LEVELS = ["Native", "Fluent", "Professional working", "Intermediate", "Basic"];

export function LanguagesEditor() {
  const l = useList("languages", () => newLanguage(), "Language");
  return (
    <div>
      <SectionHeader title="Languages" description="Spoken languages and your level." />
      <EntryList
        {...l}
        addLabel="Add language"
        empty={{ icon: <LanguagesIcon className="h-6 w-6" />, title: "No languages yet", text: "Multilingual? Recruiters love to see it." }}
        summary={(x) => ({ title: x.name, subtitle: x.level || undefined })}
        render={(x) => (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput label="Language" placeholder="Spanish" value={x.name} onChange={(ev) => l.patch(x.id, (y) => void (y.name = ev.target.value))} />
            <Field label="Level">
              <div className="flex flex-wrap gap-1.5">
                {LEVELS.map((lv) => (
                  <button
                    key={lv}
                    onClick={() => l.patch(x.id, (y) => void (y.level = y.level === lv ? "" : lv))}
                    aria-pressed={x.level === lv}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition ${
                      x.level === lv
                        ? "bg-indigo-600 text-white ring-indigo-600"
                        : "bg-white text-slate-600 ring-slate-200 hover:ring-indigo-300 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        )}
      />
    </div>
  );
}
