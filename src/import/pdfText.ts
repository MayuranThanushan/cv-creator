import { loadPdfJs } from "../lib/pdfjs";

export interface TextItemLike {
  str: string;
  transform: number[];
  width: number;
}

interface PdfDocLike {
  numPages: number;
  getPage(n: number): Promise<{ getTextContent(): Promise<{ items: unknown[] }> }>;
}

/** Rebuild reading-order lines from pdf.js text items (one page). */
export function itemsToText(items: TextItemLike[]): string {
  const rows: { y: number; parts: TextItemLike[] }[] = [];
  for (const it of items) {
    if (!it.str) continue;
    const y = it.transform[5];
    const row = rows.find((r) => Math.abs(r.y - y) < 2.5);
    if (row) row.parts.push(it);
    else rows.push({ y, parts: [it] });
  }
  rows.sort((a, b) => b.y - a.y);
  return rows
    .map((r) => {
      r.parts.sort((a, b) => a.transform[4] - b.transform[4]);
      let line = "";
      let end = -Infinity;
      for (const p of r.parts) {
        const x = p.transform[4];
        const gap = x - end;
        if (line && gap > 1 && !line.endsWith(" ") && !p.str.startsWith(" ")) line += gap > 25 ? "   " : " ";
        line += p.str;
        end = x + p.width;
      }
      return line.replace(/\s+$/, "");
    })
    .filter((l) => l.trim())
    .join("\n");
}

export async function pdfDocToText(doc: PdfDocLike): Promise<string> {
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    pages.push(itemsToText(content.items.filter((i): i is TextItemLike => typeof (i as TextItemLike).str === "string")));
  }
  return pages.join("\n");
}

/** Extract text from a PDF file entirely in the browser. */
export async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    return await pdfDocToText(await task.promise);
  } finally {
    await task.destroy();
  }
}
