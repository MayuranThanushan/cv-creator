import type { CVData, SectionKey } from "../types/cv";

export type Status = "empty" | "partial" | "done";
export type ProgressKey = "personal" | SectionKey;

const t = (s: string) => s.trim().length > 0;

export function sectionStatus(d: CVData, key: ProgressKey): Status {
  switch (key) {
    case "personal": {
      const p = d.personal;
      const filled = [p.name, p.email, p.phone, p.title, p.location].filter(t).length;
      if (!filled) return "empty";
      return t(p.name) && t(p.email) && t(p.phone) ? "done" : "partial";
    }
    case "summary":
      return !t(d.summary) ? "empty" : d.summary.trim().length >= 80 ? "done" : "partial";
    case "experience":
      if (!d.experience.length) return "empty";
      return d.experience.every((e) => t(e.role) && t(e.company) && e.bullets.some(t)) ? "done" : "partial";
    case "education":
      if (!d.education.length) return "empty";
      return d.education.every((e) => t(e.degree) && t(e.institute)) ? "done" : "partial";
    case "projects":
      if (!d.projects.length) return "empty";
      return d.projects.every((p) => t(p.name) && (t(p.description) || p.bullets.some(t))) ? "done" : "partial";
    case "skills":
      if (!d.skills.some((g) => g.items.length)) return "empty";
      return d.skills.reduce((n, g) => n + g.items.length, 0) >= 5 ? "done" : "partial";
    case "certifications":
      if (!d.certifications.length) return "empty";
      return d.certifications.every((c) => t(c.name)) ? "done" : "partial";
    case "languages":
      if (!d.languages.length) return "empty";
      return d.languages.every((l) => t(l.name)) ? "done" : "partial";
  }
}

/** Percent based on the core sections every CV needs. */
const CORE: ProgressKey[] = ["personal", "summary", "experience", "education", "skills"];

export function overallProgress(d: CVData): number {
  const score = CORE.reduce((n, k) => {
    const s = sectionStatus(d, k);
    return n + (s === "done" ? 1 : s === "partial" ? 0.5 : 0);
  }, 0);
  return Math.round((score / CORE.length) * 100);
}
