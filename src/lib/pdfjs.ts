import type * as PdfJs from "pdfjs-dist";

let lib: Promise<typeof PdfJs> | null = null;

/** Lazily loads pdf.js with its worker (kept out of the main bundle). */
export function loadPdfJs(): Promise<typeof PdfJs> {
  if (!lib) {
    lib = Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]).then(
      ([m, worker]) => {
        m.GlobalWorkerOptions.workerSrc = worker.default;
        return m;
      }
    );
  }
  return lib;
}
