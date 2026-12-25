import type { CVData } from "../types/cv";
import { useCV } from "./cvStore";
import { toast } from "./toast";

/** Apply a destructive change and offer an Undo toast. */
export function changeWithUndo(title: string, fn: (d: CVData) => void) {
  const snapshot = useCV.getState().data;
  useCV.getState().set(fn);
  toast({ title, action: { label: "Undo", onClick: () => useCV.getState().replace(snapshot) } });
}
