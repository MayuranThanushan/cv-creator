// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { STORAGE_KEY, useCV, wipeAllData } from "./cvStore";

describe("wipeAllData", () => {
  it("leaves nothing stored on the device and resets the CV", () => {
    useCV.getState().set((d) => void (d.personal.name = "Secret Person"));
    expect(localStorage.getItem(STORAGE_KEY)).toContain("Secret Person");
    wipeAllData();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(useCV.getState().data.personal.name).toBe("");
    expect(useCV.getState().view).toBe("landing");
  });
});
