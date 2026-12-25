import type { TemplateId } from "../types/cv";

export const TEMPLATES: { id: TemplateId; name: string; description: string }[] = [
  { id: "classic", name: "Classic", description: "Centered header, ruled sections. Safe for any industry." },
  { id: "modern", name: "Modern", description: "Bold accent name with clean left-aligned sections." },
  { id: "minimal", name: "Minimal", description: "Quiet and airy with understated headings." },
  { id: "compact", name: "Compact", description: "Dense layout that fits more on one page." },
  { id: "executive", name: "Executive", description: "Strong top band and spaced capitals for senior roles." },
];
