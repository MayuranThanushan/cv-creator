import { describe, it, expect } from "vitest";
import { renderPDF } from "./render";
import { TEMPLATES } from "./templateList";
import { emptyCV } from "../lib/normalize";
import { sampleCV } from "../lib/sample";

const head = async (b: Blob) => new TextDecoder().decode((await b.arrayBuffer()).slice(0, 5));

describe("renderPDF", () => {
  it("offers five templates", () => {
    expect(TEMPLATES.map((t) => t.id)).toEqual(["classic", "modern", "minimal", "compact", "executive"]);
  });

  it("renders an empty CV", async () => {
    const b = await renderPDF(emptyCV());
    expect(await head(b)).toBe("%PDF-");
  }, 30000);

  it.each(["classic", "modern", "minimal", "compact", "executive"] as const)(
    "renders the sample CV with %s",
    async (template) => {
      const cv = structuredClone(sampleCV);
      cv.settings.template = template;
      cv.settings.font = template === "executive" ? "Times-Roman" : "Helvetica";
      const b = await renderPDF(cv);
      expect(await head(b)).toBe("%PDF-");
      expect(b.size).toBeGreaterThan(2000);
    },
    30000
  );
});
