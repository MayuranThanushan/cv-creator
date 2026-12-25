import { pdf } from "@react-pdf/renderer";
import type { CVData } from "../types/cv";
import { CVDocument } from "./templates";

export function renderPDF(data: CVData): Promise<Blob> {
  return pdf(<CVDocument data={data} />).toBlob();
}
