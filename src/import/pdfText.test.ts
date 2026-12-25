import { describe, it, expect } from "vitest";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { itemsToText, pdfDocToText } from "./pdfText";
import { parseCVText } from "../lib/parseCV";
import { renderPDF } from "../pdf/render";
import { sampleCV } from "../lib/sample";

describe("itemsToText", () => {
  it("groups items on the same baseline into one line, top to bottom", () => {
    const t = itemsToText([
      { str: "World", transform: [1, 0, 0, 1, 60, 700], width: 30 },
      { str: "Hello", transform: [1, 0, 0, 1, 10, 700.4], width: 30 },
      { str: "Next line", transform: [1, 0, 0, 1, 10, 680], width: 50 },
    ]);
    expect(t).toBe("Hello World\nNext line");
  });

  it("does not insert a space between touching fragments", () => {
    const t = itemsToText([
      { str: "Java", transform: [1, 0, 0, 1, 10, 700], width: 20 },
      { str: "Script", transform: [1, 0, 0, 1, 30, 700], width: 30 },
    ]);
    expect(t).toBe("JavaScript");
  });
});

describe("PDF round trip", () => {
  it("re-imports a CV exported by this app", async () => {
    const blob = await renderPDF(sampleCV);
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
    const text = await pdfDocToText(doc);
    const r = parseCVText(text);
    expect(r.personal?.name).toBe("Alex Morgan");
    expect(r.personal?.email).toBe("alex.morgan@example.com");
    expect(r.experience).toHaveLength(2);
    expect(r.experience?.[0]).toMatchObject({
      role: "Senior Frontend Engineer",
      company: "Brightline Analytics",
      location: "London, UK",
      start: "2021-03",
      current: true,
    });
    expect(r.experience?.[0].bullets).toHaveLength(3);
    expect(r.education?.[0]).toMatchObject({ degree: "BSc Computer Science", institute: "University of Leeds" });
    expect(r.skills?.flatMap((g) => g.items)).toContain("TypeScript");
    expect(r.projects).toHaveLength(1);
    expect(r.projects?.[0]).toMatchObject({ name: "a11y-lint", tech: "TypeScript, Node.js", url: "github.com/alexmorgan/a11y-lint" });
    expect(r.certifications).toHaveLength(1);
    expect(r.certifications?.[0]).toMatchObject({ name: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services", date: "2023-05" });
    expect(r.languages?.map((l) => l.name)).toEqual(["English", "Spanish"]);
  }, 30000);
});
