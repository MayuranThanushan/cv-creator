import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileUp, Loader2, UploadCloud } from "lucide-react";
import { useCV } from "../../store/cvStore";
import { useUI } from "../../store/ui";
import { toast } from "../../store/toast";
import { mergeCV, parseCVText, type ParsedCV } from "../../lib/parseCV";
import { importJSON } from "../../lib/jsonFile";
import { overallProgress } from "../../lib/progress";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

type State =
  | { kind: "idle" }
  | { kind: "reading"; name: string }
  | { kind: "ready"; name: string; parsed: ParsedCV }
  | { kind: "error"; title: string; text: string };

const MAX_MB = 15;

function summarize(p: ParsedCV): { label: string; n: number | string }[] {
  const rows: { label: string; n: number | string }[] = [];
  if (p.personal?.name) rows.push({ label: "Name", n: p.personal.name });
  const contact = [p.personal?.email, p.personal?.phone, ...(p.personal?.links ?? []).map((l) => l.url)].filter(Boolean).length;
  if (contact) rows.push({ label: "Contact details", n: contact });
  if (p.summary) rows.push({ label: "Summary", n: "✓" });
  if (p.experience?.length) rows.push({ label: "Positions", n: p.experience.length });
  if (p.education?.length) rows.push({ label: "Education", n: p.education.length });
  if (p.projects?.length) rows.push({ label: "Projects", n: p.projects.length });
  const skills = (p.skills ?? []).reduce((n, g) => n + g.items.length, 0);
  if (skills) rows.push({ label: "Skills", n: skills });
  if (p.certifications?.length) rows.push({ label: "Certifications", n: p.certifications.length });
  if (p.languages?.length) rows.push({ label: "Languages", n: p.languages.length });
  return rows;
}

export function ImportDialog() {
  const close = useUI((s) => s.close);
  const data = useCV((s) => s.data);
  const replace = useCV((s) => s.replace);
  const setView = useCV((s) => s.setView);
  const setActive = useCV((s) => s.setActiveSection);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hasData = overallProgress(data) > 0 || data.experience.length > 0;

  const handle = async (file: File) => {
    if (file.size > MAX_MB * 1024 * 1024) {
      setState({ kind: "error", title: "File too large", text: `Please choose a file under ${MAX_MB} MB.` });
      return;
    }
    setState({ kind: "reading", name: file.name });
    try {
      if (/\.json$/i.test(file.name) || file.type === "application/json") {
        const cv = importJSON(await file.text());
        setState({ kind: "ready", name: file.name, parsed: cv });
        return;
      }
      if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
        setState({ kind: "error", title: "Unsupported file", text: "Upload a PDF of your CV, or a .json file saved from this app." });
        return;
      }
      const { extractPdfText } = await import("../../import/pdfText");
      const text = await extractPdfText(file);
      if (text.replace(/\s/g, "").length < 40) {
        setState({
          kind: "error",
          title: "No readable text found",
          text: "This PDF looks like a scanned image, so there's no text to read (and an ATS couldn't read it either). Start fresh instead. It only takes a few minutes.",
        });
        return;
      }
      const parsed = parseCVText(text);
      if (!summarize(parsed).length) {
        setState({ kind: "error", title: "Couldn't recognise the layout", text: "We read the text but couldn't find familiar sections. Try another file or fill the form manually." });
        return;
      }
      setState({ kind: "ready", name: file.name, parsed });
    } catch (e) {
      setState({ kind: "error", title: "Couldn't read that file", text: e instanceof Error ? e.message : "The file may be damaged or password-protected." });
    }
  };

  const apply = (mode: "replace" | "merge") => {
    if (state.kind !== "ready") return;
    replace(mergeCV(data, state.parsed, mode));
    setActive("personal");
    setView("builder");
    close();
    toast({ tone: "success", title: "Imported", description: "Give each section a quick check. Automatic import is never perfect." });
  };

  return (
    <Modal
      open
      onClose={close}
      icon={<FileUp className="h-5 w-5" />}
      title="Import your existing CV"
      description="Upload a PDF and we'll pre-fill the form. It's read right here in your browser and never uploaded."
      footer={
        state.kind === "ready" ? (
          <>
            <Button onClick={() => setState({ kind: "idle" })}>Choose another</Button>
            {hasData && <Button onClick={() => apply("merge")}>Add to my CV</Button>}
            <Button variant="primary" onClick={() => apply("replace")}>
              {hasData ? "Replace my CV" : "Use this"}
            </Button>
          </>
        ) : (
          <Button onClick={close}>Cancel</Button>
        )
      }
    >
      {(state.kind === "idle" || state.kind === "error") && (
        <>
          <button
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const f = e.dataTransfer.files[0];
              if (f) handle(f);
            }}
            className={`flex w-full cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
              drag ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10" : "border-slate-300 hover:border-indigo-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50"
            }`}
          >
            <UploadCloud className={`h-10 w-10 ${drag ? "text-indigo-500" : "text-slate-400"}`} />
            <span className="mt-3 text-sm font-semibold">Drop your CV here or click to browse</span>
            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">PDF (text-based) or a saved .json file · up to {MAX_MB} MB</span>
          </button>
          <input
            ref={input}
            type="file"
            accept="application/pdf,.pdf,application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handle(f);
              e.target.value = "";
            }}
          />
          {state.kind === "error" && (
            <div role="alert" className="mt-4 flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/20">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">{state.title}</p>
                <p className="mt-0.5 text-[13px] opacity-90">{state.text}</p>
              </div>
            </div>
          )}
        </>
      )}
      {state.kind === "reading" && (
        <div className="flex flex-col items-center py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
          <p className="mt-3 text-sm font-medium">Reading {state.name}…</p>
        </div>
      )}
      {state.kind === "ready" && (
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" /> Found in {state.name}
          </div>
          <dl className="mt-4 divide-y divide-slate-100 rounded-2xl bg-slate-50 px-4 ring-1 ring-slate-200 dark:divide-slate-800 dark:bg-slate-800/40 dark:ring-slate-700">
            {summarize(state.parsed).map((r) => (
              <div key={r.label} className="flex items-center justify-between py-2.5 text-sm">
                <dt className="text-slate-600 dark:text-slate-400">{r.label}</dt>
                <dd className="max-w-[60%] truncate font-semibold">{r.n}</dd>
              </div>
            ))}
          </dl>
          {hasData && (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              <strong>Replace</strong> swaps your current content (design is kept). <strong>Add</strong> fills empty fields and appends entries.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
