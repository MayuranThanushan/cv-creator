import { AlignmentType, BorderStyle, Document, LevelFormat, Packer, Paragraph, TabStopType, TextRun } from "docx";
import type { CVData, FontId } from "../types/cv";
import { contactLine, toSections } from "../lib/sections";

const DOCX_FONT: Record<FontId, string> = {
  Helvetica: "Arial",
  "Times-Roman": "Times New Roman",
  Courier: "Courier New",
};

// A4 text width in twips with 0.75" margins: 11906 - 2*1080
const RIGHT_TAB = 9746;

export async function buildDocx(data: CVData): Promise<Blob> {
  const font = DOCX_FONT[data.settings.font];
  const accent = data.settings.accent.replace("#", "");
  const children: Paragraph[] = [];

  const name = data.personal.name.trim();
  if (name) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: name, bold: true, size: 36 })],
      })
    );
  }
  if (data.personal.title.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: data.personal.title.trim(), size: 24, color: "444444" })],
      })
    );
  }
  const contact = contactLine(data);
  if (contact.length) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 },
        children: [new TextRun({ text: contact.join("  |  "), size: 19 })],
      })
    );
  }

  for (const s of toSections(data)) {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 80 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: accent, space: 2 } },
        children: [new TextRun({ text: s.title.toUpperCase(), bold: true, size: 22, color: accent })],
      })
    );
    for (const i of s.items) {
      if (s.key === "skills") {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              ...(i.heading ? [new TextRun({ text: `${i.heading}: `, bold: true })] : []),
              new TextRun(i.text ?? ""),
            ],
          })
        );
        continue;
      }
      if (i.heading || i.meta) {
        children.push(
          new Paragraph({
            spacing: { before: 80 },
            tabStops: [{ type: TabStopType.RIGHT, position: RIGHT_TAB }],
            children: [
              new TextRun({ text: i.heading ?? "", bold: true }),
              ...(i.meta ? [new TextRun({ text: `\t${i.meta}`, color: "555555" })] : []),
            ],
          })
        );
      }
      if (i.sub) children.push(new Paragraph({ children: [new TextRun({ text: i.sub, italics: true, color: "444444" })] }));
      if (i.text) children.push(new Paragraph({ spacing: { after: 40 }, children: [new TextRun(i.text)] }));
      for (const b of i.bullets ?? []) {
        children.push(new Paragraph({ numbering: { reference: "cv-bullets", level: 0 }, children: [new TextRun(b)] }));
      }
    }
  }

  const doc = new Document({
    creator: name || "CV",
    title: name ? `${name} - CV` : "CV",
    styles: { default: { document: { run: { font, size: 21 } } } },
    numbering: {
      config: [
        {
          reference: "cv-bullets",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 360, hanging: 240 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: { size: { width: 11906, height: 16838 }, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } },
        },
        children: children.length ? children : [new Paragraph("")],
      },
    ],
  });

  return Packer.toBlob(doc);
}
