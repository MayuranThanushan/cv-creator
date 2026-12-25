import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, FileDown, FileJson, FileText, FileType2 } from "lucide-react";
import { useCV } from "../../store/cvStore";
import { Button } from "../ui/Button";
import { toast } from "../../store/toast";
import { downloadBlob } from "../../export/download";
import { fileBaseName } from "../../lib/sections";

type Format = "pdf" | "docx" | "txt" | "json";

const OPTIONS: { id: Format; label: string; hint: string; icon: typeof FileDown }[] = [
  { id: "pdf", label: "PDF", hint: "Best for applying. ATS-readable", icon: FileDown },
  { id: "docx", label: "Word (.docx)", hint: "Editable in Word & Google Docs", icon: FileType2 },
  { id: "txt", label: "Plain text", hint: "For pasting into job portals", icon: FileText },
  { id: "json", label: "Save progress (.json)", hint: "Re-open later to keep editing", icon: FileJson },
];

async function build(format: Format): Promise<{ blob: Blob; ext: string }> {
  const data = useCV.getState().data;
  switch (format) {
    case "pdf": {
      const { renderPDF } = await import("../../pdf/render");
      return { blob: await renderPDF(data), ext: "pdf" };
    }
    case "docx": {
      const { buildDocx } = await import("../../export/docx");
      return { blob: await buildDocx(data), ext: "docx" };
    }
    case "txt": {
      const { toPlainText } = await import("../../export/txt");
      return { blob: new Blob([toPlainText(data)], { type: "text/plain;charset=utf-8" }), ext: "txt" };
    }
    case "json": {
      const { exportJSON } = await import("../../lib/jsonFile");
      return { blob: exportJSON(data), ext: "json" };
    }
  }
}

export function ExportMenu({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<Format | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const run = async (f: Format) => {
    setBusy(f);
    try {
      const { blob, ext } = await build(f);
      const name = `${fileBaseName(useCV.getState().data)}.${ext}`;
      downloadBlob(blob, name);
      toast({ tone: "success", title: f === "json" ? "Progress saved" : "Download ready", description: name });
      setOpen(false);
    } catch (e) {
      toast({ tone: "error", title: "Export failed", description: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div ref={root} className="relative">
      <div className="flex">
        <Button
          variant="primary"
          size={compact ? "sm" : "md"}
          className="rounded-r-none"
          loading={busy === "pdf"}
          icon={<Download className="h-4 w-4" />}
          onClick={() => run("pdf")}
        >
          {compact ? "PDF" : "Download PDF"}
        </Button>
        <Button
          variant="primary"
          size={compact ? "sm" : "md"}
          aria-label="More export formats"
          aria-haspopup="menu"
          aria-expanded={open}
          className="rounded-l-none border-l border-indigo-400/40 !px-2"
          onClick={() => setOpen((o) => !o)}
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </Button>
      </div>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-72 origin-top-right animate-pop rounded-2xl bg-white p-1.5 shadow-2xl shadow-slate-900/15 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
        >
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              role="menuitem"
              disabled={busy !== null}
              onClick={() => run(o.id)}
              className="flex w-full cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50 disabled:opacity-60 dark:hover:bg-slate-800"
            >
              <o.icon className="mt-0.5 h-4 w-4 text-slate-500" />
              <span>
                <span className="block text-sm font-medium">{busy === o.id ? "Preparing…" : o.label}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">{o.hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
