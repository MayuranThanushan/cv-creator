import { useRef } from "react";
import { ArrowRight, FileJson, FileUp, Lock, Sparkles, Wand2, ScanText, FileType2 } from "lucide-react";
import { GithubIcon } from "../ui/BrandIcons";
import { useCV } from "../../store/cvStore";
import { useUI } from "../../store/ui";
import { emptyCV } from "../../lib/normalize";
import { sampleCV } from "../../lib/sample";
import { importJSON } from "../../lib/jsonFile";
import { overallProgress } from "../../lib/progress";
import { Button } from "../ui/Button";
import { toast } from "../../store/toast";

export function Landing() {
  const data = useCV((s) => s.data);
  const replace = useCV((s) => s.replace);
  const setView = useCV((s) => s.setView);
  const setActive = useCV((s) => s.setActiveSection);
  const openDialog = useUI((s) => s.open);
  const fileRef = useRef<HTMLInputElement>(null);
  const progress = overallProgress(data);
  const hasData = progress > 0 || data.experience.length > 0;

  const start = (fresh: boolean) => {
    if (fresh) replace(emptyCV());
    setActive("personal");
    setView("builder");
  };

  const openFile = async (f: File) => {
    try {
      replace(importJSON(await f.text()));
      setActive("personal");
      setView("builder");
      toast({ tone: "success", title: "Welcome back", description: "Your saved CV is loaded." });
    } catch (e) {
      toast({ tone: "error", title: "Couldn't open that file", description: e instanceof Error ? e.message : undefined });
    }
  };

  return (
    <main className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 left-1/2 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-br from-indigo-200/60 via-violet-200/40 to-transparent blur-3xl dark:from-indigo-600/20 dark:via-violet-600/10" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(148_163_184/0.18)_1px,transparent_0)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
      </div>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-12 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
        <div className="animate-slide-up">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-indigo-700 shadow-sm ring-1 ring-indigo-100 backdrop-blur dark:bg-slate-900/80 dark:text-indigo-300 dark:ring-indigo-500/20">
            <Lock className="h-3.5 w-3.5" /> Private by design · no sign-up
          </span>
          <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-[56px] dark:text-white">
            A CV that gets past the bots{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
              and impresses humans.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            Fill in a friendly form, or import your old CV, pick a clean ATS-friendly design and download PDF or Word. Your details never leave
            your browser.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {hasData ? (
              <>
                <Button variant="primary" size="lg" onClick={() => start(false)} icon={<ArrowRight className="h-4 w-4" />}>
                  Continue my CV · {progress}%
                </Button>
                <Button size="lg" onClick={() => start(true)}>
                  Start a new one
                </Button>
              </>
            ) : (
              <>
                <Button variant="primary" size="lg" onClick={() => start(true)} icon={<Wand2 className="h-4 w-4" />}>
                  Start building, it's free
                </Button>
                <Button
                  size="lg"
                  onClick={() => {
                    replace(structuredClone(sampleCV));
                    start(false);
                  }}
                  icon={<Sparkles className="h-4 w-4" />}
                >
                  Try with sample data
                </Button>
              </>
            )}
          </div>

          <div className="mt-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Or get a head start</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <ImportCard icon={<FileUp className="h-5 w-5" />} title="Import old CV" text="Upload a PDF, we'll fill the form" onClick={() => openDialog("pdf")} />
              <ImportCard icon={<GithubIcon className="h-5 w-5" />} title="From GitHub" text="Add your best repos as projects" onClick={() => openDialog("github")} />
              <ImportCard icon={<FileJson className="h-5 w-5" />} title="Open saved file" text="Continue a .json you saved" onClick={() => fileRef.current?.click()} />
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) openFile(f);
                e.target.value = "";
              }}
            />
          </div>
        </div>

        <HeroArt />
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-4 sm:grid-cols-3">
          <Feature icon={<ScanText className="h-5 w-5" />} title="ATS-friendly by default" text="Single column, real selectable text, standard headings. Plus a built-in checker that tells you what to fix." />
          <Feature icon={<Lock className="h-5 w-5" />} title="Nothing uploaded, ever" text="Everything happens in your browser. Autosave stays on this device and one click wipes it." />
          <Feature icon={<FileType2 className="h-5 w-5" />} title="PDF, Word or plain text" text="What you see is exactly what you download. Word files stay fully editable." />
        </div>
      </section>
    </main>
  );
}

function ImportCard({ icon, title, text, onClick }: { icon: React.ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex cursor-pointer flex-col items-start rounded-2xl bg-white/80 p-4 text-left shadow-sm ring-1 ring-slate-200 backdrop-blur transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-indigo-200 dark:bg-slate-900/80 dark:ring-slate-800 dark:hover:ring-indigo-500/40"
    >
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-indigo-600 group-hover:text-white dark:bg-slate-800 dark:text-slate-300">
        {icon}
      </span>
      <span className="mt-3 text-sm font-semibold">{title}</span>
      <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{text}</span>
    </button>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-2xl bg-white/70 p-6 ring-1 ring-slate-200 backdrop-blur dark:bg-slate-900/60 dark:ring-slate-800">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">{icon}</span>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{text}</p>
    </div>
  );
}

function HeroArt() {
  const bar = (w: string, c = "bg-slate-200") => <div className={`h-1.5 rounded-full ${c}`} style={{ width: w }} />;
  return (
    <div aria-hidden className="relative mx-auto hidden w-full max-w-md animate-slide-up lg:block">
      <div className="absolute -left-6 top-10 h-[420px] w-full rotate-[-6deg] rounded-2xl bg-white/60 shadow-xl ring-1 ring-slate-200 dark:bg-slate-800/50 dark:ring-slate-700" />
      <div className="relative rounded-2xl bg-white p-8 shadow-2xl shadow-indigo-900/10 ring-1 ring-slate-200">
        <div className="flex flex-col items-center gap-2">
          <div className="h-3 w-40 rounded-full bg-slate-800" />
          {bar("30%", "bg-indigo-300")}
          <div className="mt-1 flex gap-2">
            {bar("60px")}
            {bar("60px")}
            {bar("60px")}
          </div>
        </div>
        {["Experience", "Education", "Skills"].map((t, i) => (
          <div key={t} className="mt-6">
            <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">{t}</div>
            <div className="mt-1 h-px bg-indigo-200" />
            <div className="mt-3 space-y-2">
              <div className="flex justify-between">
                {bar("45%", "bg-slate-700")}
                {bar("20%")}
              </div>
              {bar("92%")}
              {bar("85%")}
              {i === 0 && bar("78%")}
            </div>
          </div>
        ))}
        <div className="absolute -right-5 top-24 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-xl ring-1 ring-slate-200">
          <div className="relative grid h-10 w-10 place-items-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
              <circle cx="18" cy="18" r="15" fill="none" stroke="#e2e8f0" strokeWidth="4" />
              <circle cx="18" cy="18" r="15" fill="none" stroke="#10b981" strokeWidth="4" strokeDasharray="94" strokeDashoffset="7" strokeLinecap="round" />
            </svg>
            <span className="text-[11px] font-bold text-slate-800">92</span>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">ATS score</p>
            <p className="text-[11px] text-emerald-600">Looking great</p>
          </div>
        </div>
        <div className="absolute -left-6 bottom-16 flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-xl ring-1 ring-slate-200">
          <Lock className="h-4 w-4 text-indigo-600" />
          <span className="text-xs font-medium text-slate-700">Stays in your browser</span>
        </div>
      </div>
    </div>
  );
}
