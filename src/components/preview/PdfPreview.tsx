import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { CVData } from "../../types/cv";
import { renderPDF } from "../../pdf/render";
import { loadPdfJs } from "../../lib/pdfjs";

const RENDER_WIDTH = 1100; // px per page bitmap; crisp on retina at typical preview sizes

async function pdfToImages(blob: Blob): Promise<string[]> {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
  const doc = await loadingTask.promise;
  const urls: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: RENDER_WIDTH / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
    const img = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/png"));
    urls.push(URL.createObjectURL(img));
  }
  await loadingTask.destroy();
  return urls;
}

/**
 * Renders the exact PDF that will be downloaded (preview == export), drawn
 * with pdf.js so it works on every browser including mobile.
 * Debounced; keeps the previous render visible while the next is built.
 */
export default function PdfPreview({ data, delay = 450, empty = false }: { data: CVData; delay?: number; empty?: boolean }) {
  const [pages, setPages] = useState<string[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const live = useRef<string[]>([]);

  useEffect(() => {
    const mine = ++seq.current;
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const urls = await pdfToImages(await renderPDF(data));
        if (mine !== seq.current) {
          urls.forEach(URL.revokeObjectURL);
          return;
        }
        const old = live.current;
        live.current = urls;
        setPages(urls);
        setError(null);
        setTimeout(() => old.forEach(URL.revokeObjectURL), 1000);
      } catch (e) {
        if (mine === seq.current) setError(e instanceof Error ? e.message : "Could not render preview");
      } finally {
        if (mine === seq.current) setBusy(false);
      }
    }, delay);
    return () => clearTimeout(t);
  }, [data, delay]);

  useEffect(() => () => live.current.forEach(URL.revokeObjectURL), []);

  return (
    <div className="relative h-full w-full">
      <div className="h-full overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto flex max-w-[720px] flex-col gap-6">
          {pages.length === 0 && !error && (
            <div className="aspect-[1/1.414] w-full animate-pulse rounded-sm bg-white shadow-lg dark:bg-slate-800" />
          )}
          {pages.map((src, i) => (
            <div key={src} className="relative">
              <img
                src={src}
                alt={`CV page ${i + 1} of ${pages.length}`}
                className="w-full rounded-sm bg-white shadow-[0_10px_40px_-12px_rgba(15,23,42,0.35)] ring-1 ring-slate-900/5"
                draggable={false}
              />
              {empty && i === 0 && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center p-8">
                  <div className="max-w-[16rem] text-center">
                    <p className="text-sm font-semibold text-slate-700">Your CV appears here</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">Start typing on the left. This preview is exactly what you'll download.</p>
                  </div>
                </div>
              )}
            </div>
          ))}
          {pages.length > 1 && (
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              {pages.length} pages · most recruiters prefer 1–2
            </p>
          )}
        </div>
      </div>
      {error && (
        <div className="absolute inset-x-4 top-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">
          Preview failed: {error}
        </div>
      )}
      <div
        aria-live="polite"
        className={`pointer-events-none absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-white shadow backdrop-blur transition-opacity duration-200 ${
          busy ? "opacity-100" : "opacity-0"
        }`}
      >
        <Loader2 className="h-3 w-3 animate-spin" /> {busy ? "Updating" : "Up to date"}
      </div>
    </div>
  );
}
