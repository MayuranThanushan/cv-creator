import type { CVData } from "../types/cv";
import { contactLine, toSections } from "../lib/sections";

/** Plain-text CV: the most ATS-safe format, also handy for pasting into job portals. */
export function toPlainText(data: CVData): string {
  const out: string[] = [];
  const name = data.personal.name.trim();
  const title = data.personal.title.trim();
  if (name) out.push(name);
  if (title) out.push(title);
  const contact = contactLine(data);
  if (contact.length) out.push(contact.join(" | "));

  for (const s of toSections(data)) {
    if (out.length) out.push("");
    out.push(s.title.toUpperCase());
    for (const i of s.items) {
      if (s.key === "skills") {
        out.push(i.heading ? `${i.heading}: ${i.text}` : i.text ?? "");
        continue;
      }
      const head = [i.heading, i.sub].filter(Boolean).join(" — ");
      const line = [head, i.meta].filter(Boolean).join(" | ");
      if (line) out.push(line);
      if (i.text) out.push(i.text);
      for (const b of i.bullets ?? []) out.push(`- ${b}`);
    }
  }
  return out.join("\n") + "\n";
}
