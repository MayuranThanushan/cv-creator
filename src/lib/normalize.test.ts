import { describe, it, expect } from "vitest";
import { emptyCV, normalizeCV } from "./normalize";
import { sampleCV } from "./sample";

const stripIds = (v: unknown): unknown =>
  JSON.parse(JSON.stringify(v, (k, val) => (k === "id" ? undefined : val)));

describe("normalizeCV", () => {
  it("fills every default from an empty object", () => {
    expect(stripIds(normalizeCV({}))).toEqual(stripIds(emptyCV()));
  });

  it("keeps known values and fills missing nested fields with ids", () => {
    const cv = normalizeCV({ personal: { name: "A" }, experience: [{ role: "x" }] });
    expect(cv.personal.name).toBe("A");
    expect(cv.personal.email).toBe("");
    expect(cv.experience[0].role).toBe("x");
    expect(cv.experience[0].bullets).toEqual([]);
    expect(cv.experience[0].current).toBe(false);
    expect(typeof cv.experience[0].id).toBe("string");
    expect(cv.experience[0].id.length).toBeGreaterThan(0);
  });

  it("returns an empty CV for garbage input", () => {
    expect(stripIds(normalizeCV("garbage"))).toEqual(stripIds(emptyCV()));
    expect(stripIds(normalizeCV(null))).toEqual(stripIds(emptyCV()));
  });

  it("falls back to classic for an unknown template", () => {
    expect(normalizeCV({ settings: { template: "nope" } }).settings.template).toBe("classic");
  });

  it("drops unknown section keys and appends missing ones to sectionOrder", () => {
    const cv = normalizeCV({ settings: { sectionOrder: ["skills", "bogus"] } });
    expect(cv.settings.sectionOrder[0]).toBe("skills");
    expect(cv.settings.sectionOrder).not.toContain("bogus");
    expect(cv.settings.sectionOrder).toHaveLength(emptyCV().settings.sectionOrder.length);
  });

  it("drops non-string bullets and skill items", () => {
    const cv = normalizeCV({
      experience: [{ bullets: ["ok", 3, null] }],
      skills: [{ name: "Lang", items: ["TS", {}, "Go"] }],
    });
    expect(cv.experience[0].bullets).toEqual(["ok"]);
    expect(cv.skills[0].items).toEqual(["TS", "Go"]);
  });

  it("sample CV is already normalized", () => {
    expect(normalizeCV(sampleCV)).toEqual(sampleCV);
  });
});
