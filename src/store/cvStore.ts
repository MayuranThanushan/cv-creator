import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CVData, SectionKey } from "../types/cv";
import { emptyCV, normalizeCV } from "../lib/normalize";

export type EditorSection = "personal" | SectionKey | "design" | "ats";
export type View = "landing" | "builder";

export interface Store {
  data: CVData;
  view: View;
  activeSection: EditorSection;
  /** Mutate a draft copy of the CV. */
  set: (fn: (draft: CVData) => void) => void;
  replace: (data: CVData) => void;
  reset: () => void;
  setView: (view: View) => void;
  setActiveSection: (s: EditorSection) => void;
}

export const STORAGE_KEY = "cv-creator:v1";

export const useCV = create<Store>()(
  persist(
    (set) => ({
      data: emptyCV(),
      view: "landing",
      activeSection: "personal",
      set: (fn) =>
        set((s) => {
          const draft = structuredClone(s.data);
          fn(draft);
          return { data: draft };
        }),
      replace: (data) => set({ data: normalizeCV(data) }),
      reset: () => set({ data: emptyCV(), view: "landing", activeSection: "personal" }),
      setView: (view) => set({ view }),
      setActiveSection: (activeSection) => set({ activeSection }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ data: s.data, view: s.view }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Store>;
        return {
          ...current,
          data: normalizeCV(p.data),
          view: p.view === "builder" ? "builder" : "landing",
        };
      },
    }
  )
);

/** Reset the CV and remove it from this device. Reset first: it would otherwise re-save the empty state. */
export function wipeAllData() {
  useCV.getState().reset();
  useCV.persist.clearStorage();
}
