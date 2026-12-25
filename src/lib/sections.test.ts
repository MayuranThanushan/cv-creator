import { describe, it, expect } from "vitest";
import { contactHref, contactLine, fileBaseName, formatDate, formatRange, toSections } from "./sections";
import { toPlainText } from "../export/txt";
import { emptyCV, normalizeCV } from "./normalize";
import { sampleCV } from "./sample";

describe("formatRange", () => {
  it("formats month values and current", () => {
    expect(formatRange("2020-01", "", true)).toBe("Jan 2020 – Present");
    expect(formatRange("2018-01", "2021-02", false)).toBe("Jan 2018 – Feb 2021");
  });
  it("returns empty string when nothing set", () => {
    expect(formatRange("", "", false)).toBe("");
  });
  it("shows a single side when only one is set", () => {
    expect(formatRange("2019-05", "", false)).toBe("May 2019");
    expect(formatRange("", "2019-05", false)).toBe("May 2019");
  });
  it("passes free text through", () => {
    expect(formatDate("Summer 2020")).toBe("Summer 2020");
  });
});

describe("toSections", () => {
  it("returns no sections for an empty CV", () => {
    expect(toSections(emptyCV())).toEqual([]);
  });

  it("drops blank bullets", () => {
    const cv = normalizeCV({ experience: [{ role: "Dev", bullets: ["Did X", "  ", ""] }] });
    const exp = toSections(cv).find((s) => s.key === "experience")!;
    expect(exp.items[0].bullets).toEqual(["Did X"]);
  });

  it("skips entries with no content at all", () => {
    const cv = normalizeCV({ experience: [{}], education: [{ degree: "BSc" }] });
    const keys = toSections(cv).map((s) => s.key);
    expect(keys).toEqual(["education"]);
  });

  it("excludes hidden sections", () => {
    const cv = structuredClone(sampleCV);
    cv.settings.hidden = ["projects"];
    expect(toSections(cv).map((s) => s.key)).not.toContain("projects");
  });

  it("follows sectionOrder", () => {
    const cv = structuredClone(sampleCV);
    cv.settings.sectionOrder = ["skills", "summary", "experience", "education", "projects", "certifications", "languages"];
    expect(toSections(cv).map((s) => s.key).slice(0, 2)).toEqual(["skills", "summary"]);
  });
});

describe("contactLine", () => {
  it("lists only non-empty parts", () => {
    const cv = normalizeCV({ personal: { email: "a@b.co", links: [{ url: "" }, { url: "x.dev" }] } });
    expect(contactLine(cv)).toEqual(["a@b.co", "x.dev"]);
  });
});

describe("toPlainText", () => {
  it("has no undefined or dangling separators for an empty CV", () => {
    const t = toPlainText(emptyCV());
    expect(t).not.toContain("undefined");
    expect(t).not.toMatch(/(^|\n)\s*[•|]\s*($|\n)/);
  });
  it("includes section headings and bullets for sample", () => {
    const t = toPlainText(sampleCV);
    expect(t).toContain("EXPERIENCE");
    expect(t).toContain("- Led the rewrite");
    expect(t.startsWith("Alex Morgan")).toBe(true);
  });
});

describe("fileBaseName", () => {
  it("sanitizes names", () => {
    expect(fileBaseName(normalizeCV({ personal: { name: "Jané O'Neil" } }))).toBe("Jane_ONeil_CV");
    expect(fileBaseName(emptyCV())).toBe("CV");
  });
});

describe("contactHref", () => {
  it("links emails with mailto", () => {
    expect(contactHref("jane@example.com")).toBe("mailto:jane@example.com");
  });
  it("links web addresses with https", () => {
    expect(contactHref("github.com/jane")).toBe("https://github.com/jane");
    expect(contactHref("https://jane.dev")).toBe("https://jane.dev");
  });
  it("links phone numbers with tel, including dotted ones", () => {
    expect(contactHref("555.123.4567")).toBe("tel:5551234567");
    expect(contactHref("+44 20 7946 0958")).toBe("tel:+442079460958");
  });
  it("does not link plain text", () => {
    expect(contactHref("London, UK")).toBe("");
    expect(contactHref("St. Albans")).toBe("");
  });
});
