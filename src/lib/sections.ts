import type { CVData, SectionKey } from "../types/cv";

export interface SectionItem {
  heading?: string;
  sub?: string;
  meta?: string;
  text?: string;
  bullets?: string[];
}

export interface Section {
  key: SectionKey;
  title: string;
  items: SectionItem[];
}

export const SECTION_TITLES: Record<SectionKey, string> = {
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  skills: "Skills",
  certifications: "Certifications",
  languages: "Languages",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2020-01" → "Jan 2020"; anything else is passed through trimmed. */
export function formatDate(v: string): string {
  const s = (v ?? "").trim();
  const m = /^(\d{4})-(\d{2})$/.exec(s);
  if (m) {
    const mi = Number(m[2]) - 1;
    if (mi >= 0 && mi < 12) return `${MONTHS[mi]} ${m[1]}`;
  }
  return s;
}

export function formatRange(start: string, end: string, current: boolean): string {
  const a = formatDate(start);
  const b = current ? "Present" : formatDate(end);
  if (a && b) return `${a} – ${b}`;
  return a || b;
}

const clean = (s: string) => (s ?? "").trim();
const join = (parts: string[], sep: string) => parts.map(clean).filter(Boolean).join(sep);
const bullets = (b: string[]) => b.map(clean).filter(Boolean);
const hasContent = (i: SectionItem) =>
  Boolean(i.heading || i.sub || i.meta || i.text || (i.bullets && i.bullets.length));

export function contactLine(data: CVData): string[] {
  const p = data.personal;
  return [p.email, p.phone, p.location, ...p.links.map((l) => l.url)].map(clean).filter(Boolean);
}

function itemsFor(key: SectionKey, d: CVData): SectionItem[] {
  switch (key) {
    case "summary":
      return clean(d.summary) ? [{ text: clean(d.summary) }] : [];
    case "experience":
      return d.experience.map((e) => ({
        heading: clean(e.role),
        sub: join([e.company, e.location], " · "),
        meta: formatRange(e.start, e.end, e.current),
        bullets: bullets(e.bullets),
      }));
    case "education":
      return d.education.map((e) => ({
        heading: clean(e.degree),
        sub: join([e.institute, e.location], " · "),
        meta: formatRange(e.start, e.end, false),
        text: join([e.grade, e.details], ". "),
      }));
    case "projects":
      return d.projects.map((p) => ({
        heading: clean(p.name),
        sub: join([p.tech, p.url], " · "),
        text: clean(p.description),
        bullets: bullets(p.bullets),
      }));
    case "skills":
      return d.skills
        .map((g) => ({ name: clean(g.name), items: g.items.map(clean).filter(Boolean) }))
        .filter((g) => g.items.length)
        .map((g) => ({ heading: g.name || undefined, text: g.items.join(", ") }));
    case "certifications":
      return d.certifications.map((c) => ({
        heading: clean(c.name),
        sub: clean(c.issuer),
        meta: formatDate(c.date),
      }));
    case "languages":
      {
        const langs = d.languages
          .filter((l) => clean(l.name))
          .map((l) => (clean(l.level) ? `${clean(l.name)} (${clean(l.level)})` : clean(l.name)));
        return langs.length ? [{ text: langs.join(" · ") }] : [];
      }
  }
}

export function toSections(data: CVData): Section[] {
  return data.settings.sectionOrder
    .filter((k) => !data.settings.hidden.includes(k))
    .map((key) => ({
      key,
      title: SECTION_TITLES[key],
      items: itemsFor(key, data)
        .map((i) => Object.fromEntries(Object.entries(i).filter(([, v]) => (Array.isArray(v) ? true : Boolean(v)))) as SectionItem)
        .filter(hasContent),
    }))
    .filter((s) => s.items.length > 0);
}

export function fileBaseName(data: CVData): string {
  const base = data.personal.name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .trim()
    .replace(/\s+/g, "_");
  return base ? `${base}_CV` : "CV";
}

/** Link target for one contact item: mailto, tel, https, or "" for plain text. */
export function contactHref(item: string): string {
  const c = item.trim();
  if (/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(c)) return `mailto:${c}`;
  if (/^\+?[\d\s().-]{7,}$/.test(c) && (c.match(/\d/g) ?? []).length >= 7) return `tel:${c.replace(/[^\d+]/g, "")}`;
  if (/^https?:\/\//i.test(c)) return c;
  if (!/\s/.test(c) && /^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(c)) return `https://${c}`;
  return "";
}
