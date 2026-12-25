import type { CVData } from "../types/cv";
import { normalizeCV } from "./normalize";

const FORMAT = "cv-creator";

export function exportJSON(data: CVData): Blob {
  const payload = { format: FORMAT, version: 1, savedAt: new Date().toISOString(), data };
  return new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
}

/** Parse a saved file. Accepts our wrapper or a bare CVData object. Throws on anything else. */
export function importJSON(text: string): CVData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("This file isn't valid JSON.");
  }
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
  const candidate = o && o.format === FORMAT ? o.data : o;
  const c = candidate && typeof candidate === "object" ? (candidate as Record<string, unknown>) : null;
  if (!c || !c.personal || typeof c.personal !== "object") {
    throw new Error("This doesn't look like a CV saved from this app.");
  }
  return normalizeCV(c);
}
