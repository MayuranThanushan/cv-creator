import { describe, it, expect } from "vitest";
import JSZip from "jszip";
import { buildDocx } from "./docx";
import { emptyCV } from "../lib/normalize";
import { sampleCV } from "../lib/sample";

async function docXml(blob: Blob, part = "word/document.xml") {
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  return zip.file(part)!.async("string");
}

describe("buildDocx", () => {
  it("builds a document for an empty CV", async () => {
    const blob = await buildDocx(emptyCV());
    expect(blob.size).toBeGreaterThan(0);
  });

  it("contains real text and uses list bullets, not tables", async () => {
    const xml = await docXml(await buildDocx(sampleCV));
    expect(xml).toContain("Alex Morgan");
    expect(xml).toContain("Led the rewrite");
    expect(xml).toContain("<w:numPr>");
    expect(xml).not.toContain("<w:tbl>");
  });

  it("uses the chosen font", async () => {
    const cv = structuredClone(sampleCV);
    cv.settings.font = "Times-Roman";
    const xml = await docXml(await buildDocx(cv), "word/styles.xml");
    expect(xml).toContain("Times New Roman");
  });
});
