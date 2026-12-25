import { describe, it, expect } from "vitest";
import { overallProgress, sectionStatus } from "./progress";
import { emptyCV, normalizeCV } from "./normalize";
import { sampleCV } from "./sample";

describe("sectionStatus", () => {
  it("is empty for a fresh CV", () => {
    expect(sectionStatus(emptyCV(), "personal")).toBe("empty");
    expect(sectionStatus(emptyCV(), "experience")).toBe("empty");
  });
  it("personal is partial without email, done with name+email+phone", () => {
    expect(sectionStatus(normalizeCV({ personal: { name: "A" } }), "personal")).toBe("partial");
    expect(sectionStatus(normalizeCV({ personal: { name: "A", email: "a@b.co", phone: "1" } }), "personal")).toBe("done");
  });
  it("experience is partial when an entry has no bullets", () => {
    expect(sectionStatus(normalizeCV({ experience: [{ role: "Dev", company: "X" }] }), "experience")).toBe("partial");
    expect(sectionStatus(normalizeCV({ experience: [{ role: "Dev", company: "X", bullets: ["a"] }] }), "experience")).toBe("done");
  });
  it("sample CV is fully done", () => {
    expect(overallProgress(sampleCV)).toBe(100);
  });
  it("empty CV is 0%", () => {
    expect(overallProgress(emptyCV())).toBe(0);
  });
});
