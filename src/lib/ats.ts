import type { CVData, SectionKey } from "../types/cv";

export type Level = "error" | "warn" | "tip";
export interface Issue {
  id: string;
  level: Level;
  message: string;
  section: SectionKey | "personal";
}
export interface AtsReport {
  score: number;
  issues: Issue[];
}

const PENALTY: Record<Level, number> = { error: 25, warn: 8, tip: 3 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WEAK = /^(responsible for|worked on|helped( with)?|assisted( with)?|in charge of|duties included|tasked with)\b/i;
const FIRST_PERSON = /(^|\s)(I|my|me)(\s|$|')/;

const t = (s: string) => s.trim();

export function checkATS(d: CVData): AtsReport {
  const issues: Issue[] = [];
  const add = (id: string, level: Level, section: Issue["section"], message: string) => issues.push({ id, level, section, message });
  const p = d.personal;
  const hidden = (k: SectionKey) => d.settings.hidden.includes(k);

  // Contact
  if (!t(p.name)) add("missing-name", "error", "personal", "Add your full name so the ATS can identify you.");
  if (!t(p.email)) add("missing-email", "error", "personal", "Add an email address so recruiters can contact you.");
  else if (!EMAIL_RE.test(t(p.email))) add("invalid-email", "error", "personal", "Your email address looks incomplete.");
  if (!t(p.phone)) add("missing-phone", "warn", "personal", "Add a phone number. Many recruiters call first.");
  if (!t(p.title)) add("missing-title", "warn", "personal", "Add a target job title; ATS match it against the role.");
  if (!t(p.location)) add("missing-location", "tip", "personal", "Add your city and country. Some searches filter by location.");

  // Summary
  const sum = t(d.summary);
  if (!sum || hidden("summary")) add("missing-summary", "warn", "summary", "Add a 2–4 sentence summary with keywords from the job ad.");
  else if (sum.length > 600) add("long-summary", "warn", "summary", "Your summary is long. Keep it under ~600 characters.");
  else if (sum.length < 120) add("short-summary", "tip", "summary", "Your summary is short. Add a proof point with a number.");
  if (sum && FIRST_PERSON.test(sum)) add("first-person", "tip", "summary", 'Drop "I" and "my"; CVs read better in implied first person.');

  // Experience / projects
  const jobs = hidden("experience") ? [] : d.experience.filter((e) => t(e.role) || t(e.company));
  const projects = hidden("projects") ? [] : d.projects.filter((x) => t(x.name));
  if (!jobs.length && !projects.length) {
    add("no-experience", "error", "experience", "Add at least one job, internship or project.");
  }
  if (jobs.some((e) => !t(e.start) || (!e.current && !t(e.end)))) {
    add("missing-dates", "warn", "experience", "Some positions are missing dates. ATS use them to calculate experience.");
  }
  if (jobs.some((e) => !e.bullets.some((b) => t(b)))) {
    add("no-bullets", "warn", "experience", "Add 3–5 achievement bullets to every position.");
  }
  const bullets = [...jobs.flatMap((e) => e.bullets), ...projects.flatMap((x) => x.bullets)].map(t).filter(Boolean);
  if (bullets.length) {
    const withNumbers = bullets.filter((b) => /\d/.test(b)).length;
    if (withNumbers / bullets.length < 0.5) {
      add("quantify", "tip", "experience", "Quantify results: add numbers (%, £, users, time saved) to more bullets.");
    }
    if (bullets.some((b) => WEAK.test(b))) {
      add("weak-verbs", "tip", "experience", 'Start bullets with strong verbs (Led, Built, Cut) instead of "Responsible for".');
    }
    if (bullets.some((b) => b.length > 220)) {
      add("long-bullets", "tip", "experience", "Some bullets are very long. Aim for one or two lines each.");
    }
  }

  // Education
  if (hidden("education") || !d.education.some((e) => t(e.degree) || t(e.institute))) {
    add("missing-education", "tip", "education", "Add your education. Many ATS filters check for it.");
  }

  // Skills
  const skillCount = hidden("skills") ? 0 : d.skills.reduce((n, g) => n + g.items.filter(t).length, 0);
  if (!skillCount) add("missing-skills", "warn", "skills", "Add a skills section; it's where most keyword matches happen.");
  else if (skillCount < 6) add("few-skills", "tip", "skills", "List at least 6–10 relevant skills.");

  const rank: Record<Level, number> = { error: 0, warn: 1, tip: 2 };
  issues.sort((a, b) => rank[a.level] - rank[b.level]);
  const score = Math.max(0, Math.min(100, 100 - issues.reduce((n, i) => n + PENALTY[i.level], 0)));
  return { score, issues };
}
