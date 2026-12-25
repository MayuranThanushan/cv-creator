import { describe, it, expect } from "vitest";
import { checkATS } from "./ats";
import { emptyCV, normalizeCV } from "./normalize";
import { sampleCV } from "./sample";

const ids = (r: ReturnType<typeof checkATS>) => r.issues.map((i) => i.id);

describe("checkATS", () => {
  it("scores an empty CV very low with missing name and email errors", () => {
    const r = checkATS(emptyCV());
    expect(r.score).toBeLessThan(20);
    const errs = r.issues.filter((i) => i.level === "error").map((i) => i.id);
    expect(errs).toContain("missing-name");
    expect(errs).toContain("missing-email");
  });

  it("scores the sample CV at least 80", () => {
    expect(checkATS(sampleCV).score).toBeGreaterThanOrEqual(80);
  });

  it("suggests quantifying when bullets have no numbers", () => {
    const cv = structuredClone(sampleCV);
    cv.experience.forEach((e) => (e.bullets = ["Built things", "Improved stuff"]));
    const q = checkATS(cv).issues.find((i) => i.id === "quantify");
    expect(q?.level).toBe("tip");
    expect(q?.section).toBe("experience");
  });

  it("warns when the summary is over 600 characters", () => {
    const cv = structuredClone(sampleCV);
    cv.summary = "x".repeat(601);
    expect(checkATS(cv).issues.find((i) => i.id === "long-summary")?.level).toBe("warn");
  });

  it("flags an invalid email as an error", () => {
    const cv = normalizeCV({ ...sampleCV, personal: { ...sampleCV.personal, email: "alex@" } });
    expect(checkATS(cv).issues.find((i) => i.id === "invalid-email")?.level).toBe("error");
  });

  it("flags weak openers like 'Responsible for'", () => {
    const cv = structuredClone(sampleCV);
    cv.experience[0].bullets = ["Responsible for the website with 3 pages"];
    expect(ids(checkATS(cv))).toContain("weak-verbs");
  });

  it("orders errors before warnings before tips", () => {
    const levels = checkATS(emptyCV()).issues.map((i) => i.level);
    const rank = { error: 0, warn: 1, tip: 2 };
    expect(levels.map((l) => rank[l])).toEqual([...levels.map((l) => rank[l])].sort());
  });

  it("score is always between 0 and 100", () => {
    for (const cv of [emptyCV(), sampleCV]) {
      const s = checkATS(cv).score;
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(100);
    }
  });
});
