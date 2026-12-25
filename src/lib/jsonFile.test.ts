import { describe, it, expect } from "vitest";
import { exportJSON, importJSON } from "./jsonFile";
import { sampleCV } from "./sample";

describe("JSON save file", () => {
  it("round-trips the sample CV", async () => {
    const text = await exportJSON(sampleCV).text();
    expect(importJSON(text)).toEqual(sampleCV);
  });
  it("rejects invalid JSON", () => {
    expect(() => importJSON("not json")).toThrow(/valid/i);
  });
  it("rejects JSON that is not a CV", () => {
    expect(() => importJSON("{}")).toThrow(/CV/);
    expect(() => importJSON("[1,2]")).toThrow(/CV/);
  });
  it("accepts a bare CVData object (no wrapper)", () => {
    expect(importJSON(JSON.stringify(sampleCV)).personal.name).toBe("Alex Morgan");
  });
});
