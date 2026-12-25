import { Globe, Link2, Plus, X } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "../ui/BrandIcons";
import { useCV } from "../../store/cvStore";
import { newLink } from "../../lib/normalize";
import { TextInput, inputCls } from "../ui/Field";
import { SectionHeader } from "./SectionHeader";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const QUICK = [
  { label: "LinkedIn", icon: LinkedinIcon, placeholder: "linkedin.com/in/your-name" },
  { label: "GitHub", icon: GithubIcon, placeholder: "github.com/username" },
  { label: "Portfolio", icon: Globe, placeholder: "yourname.dev" },
];

export function PersonalEditor() {
  const p = useCV((s) => s.data.personal);
  const set = useCV((s) => s.set);
  const field = (k: "name" | "title" | "email" | "phone" | "location") => ({
    value: p[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set((d) => void (d.personal[k] = e.target.value)),
  });
  const emailError = p.email && !EMAIL_RE.test(p.email.trim()) ? "That email doesn't look right" : undefined;
  const missingQuick = QUICK.filter((q) => !p.links.some((l) => l.label.toLowerCase() === q.label.toLowerCase()));

  return (
    <div>
      <SectionHeader title="Personal details" description="How recruiters will reach you. Keep it simple: no photo, age or address needed." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextInput label="Full name" autoComplete="name" placeholder="Alex Morgan" wrapClass="sm:col-span-2" {...field("name")} />
        <TextInput
          label="Target job title"
          placeholder="Senior Frontend Engineer"
          hint="Match the job you're applying for, since ATS search on titles."
          wrapClass="sm:col-span-2"
          {...field("title")}
        />
        <TextInput label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={emailError} {...field("email")} />
        <TextInput label="Phone" type="tel" autoComplete="tel" placeholder="+44 20 7946 0958" {...field("phone")} />
        <TextInput label="Location" autoComplete="address-level2" placeholder="London, UK" hint="City and country is enough." wrapClass="sm:col-span-2" {...field("location")} />
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-semibold">Links</h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Shown as plain text so ATS can read them.</p>
        <div className="mt-3 space-y-2">
          {p.links.map((l) => (
            <div key={l.id} className="flex animate-fade-in items-center gap-2">
              <input
                aria-label="Link label"
                className={`${inputCls} !w-32 shrink-0`}
                placeholder="Label"
                value={l.label}
                onChange={(e) => set((d) => void (d.personal.links.find((x) => x.id === l.id)!.label = e.target.value))}
              />
              <input
                aria-label={`${l.label || "Link"} URL`}
                className={inputCls}
                placeholder={QUICK.find((q) => q.label === l.label)?.placeholder ?? "https://"}
                value={l.url}
                inputMode="url"
                onChange={(e) => set((d) => void (d.personal.links.find((x) => x.id === l.id)!.url = e.target.value))}
                onBlur={(e) => {
                  const cleaned = e.target.value.trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
                  if (cleaned !== e.target.value) set((d) => void (d.personal.links.find((x) => x.id === l.id)!.url = cleaned));
                }}
              />
              <button
                aria-label={`Remove ${l.label || "link"}`}
                onClick={() => set((d) => void (d.personal.links = d.personal.links.filter((x) => x.id !== l.id)))}
                className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {missingQuick.map((q) => (
            <button
              key={q.label}
              onClick={() => set((d) => void d.personal.links.push(newLink({ label: q.label })))}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 ring-1 ring-slate-200 transition hover:text-indigo-600 hover:ring-indigo-300 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
            >
              <q.icon className="h-3.5 w-3.5" /> {q.label}
            </button>
          ))}
          <button
            onClick={() => set((d) => void d.personal.links.push(newLink()))}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-slate-500 ring-1 ring-dashed ring-slate-300 transition hover:text-indigo-600 hover:ring-indigo-300 dark:text-slate-400 dark:ring-slate-700"
          >
            {p.links.length ? <Plus className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />} Other link
          </button>
        </div>
      </div>
    </div>
  );
}
