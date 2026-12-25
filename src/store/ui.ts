import { create } from "zustand";

export type DialogId = null | "pdf" | "github" | "wipe";

interface UIStore {
  dialog: DialogId;
  open: (d: Exclude<DialogId, null>) => void;
  close: () => void;
  mobileTab: "edit" | "preview";
  setMobileTab: (t: "edit" | "preview") => void;
}

export const useUI = create<UIStore>((set) => ({
  dialog: null,
  open: (dialog) => set({ dialog }),
  close: () => set({ dialog: null }),
  mobileTab: "edit",
  setMobileTab: (mobileTab) => set({ mobileTab }),
}));
