import type {
  CVData,
  Cert,
  Education,
  Experience,
  FontId,
  Language,
  Link,
  Project,
  SectionKey,
  SkillGroup,
  TemplateId,
} from "../types/cv";

export const SECTION_KEYS: SectionKey[] = [
  "summary",
  "experience",
  "education",
  "projects",
  "skills",
  "certifications",
  "languages",
];
export const TEMPLATE_IDS: TemplateId[] = ["classic", "modern", "minimal", "compact", "executive"];
export const FONT_IDS: FontId[] = ["Helvetica", "Times-Roman", "Courier"];
export const DEFAULT_ACCENT = "#4f46e5";

export const uid = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const str = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const list = <T>(v: unknown, fn: (o: Obj) => T): T[] => (Array.isArray(v) ? v.map((x) => fn(obj(x))) : []);
const id = (o: Obj): string => (typeof o.id === "string" && o.id ? o.id : uid());

export const newLink = (o: Obj = {}): Link => ({ id: id(o), label: str(o.label), url: str(o.url) });
export const newExperience = (o: Obj = {}): Experience => ({
  id: id(o),
  role: str(o.role),
  company: str(o.company),
  location: str(o.location),
  start: str(o.start),
  end: str(o.end),
  current: o.current === true,
  bullets: strs(o.bullets),
});
export const newEducation = (o: Obj = {}): Education => ({
  id: id(o),
  degree: str(o.degree),
  institute: str(o.institute),
  location: str(o.location),
  start: str(o.start),
  end: str(o.end),
  grade: str(o.grade),
  details: str(o.details),
});
export const newProject = (o: Obj = {}): Project => ({
  id: id(o),
  name: str(o.name),
  url: str(o.url),
  tech: str(o.tech),
  description: str(o.description),
  bullets: strs(o.bullets),
});
export const newSkillGroup = (o: Obj = {}): SkillGroup => ({ id: id(o), name: str(o.name), items: strs(o.items) });
export const newCert = (o: Obj = {}): Cert => ({ id: id(o), name: str(o.name), issuer: str(o.issuer), date: str(o.date) });
export const newLanguage = (o: Obj = {}): Language => ({ id: id(o), name: str(o.name), level: str(o.level) });

export function emptyCV(): CVData {
  return normalizeCV({});
}

export function normalizeCV(input: unknown): CVData {
  const o = obj(input);
  const p = obj(o.personal);
  const s = obj(o.settings);

  const order = strs(s.sectionOrder).filter((k): k is SectionKey => SECTION_KEYS.includes(k as SectionKey));
  const uniqueOrder = [...new Set(order)];
  const sectionOrder = [...uniqueOrder, ...SECTION_KEYS.filter((k) => !uniqueOrder.includes(k))];
  const hidden = [...new Set(strs(s.hidden).filter((k): k is SectionKey => SECTION_KEYS.includes(k as SectionKey)))];

  const accent = typeof s.accent === "string" && /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : DEFAULT_ACCENT;

  return {
    personal: {
      name: str(p.name),
      title: str(p.title),
      email: str(p.email),
      phone: str(p.phone),
      location: str(p.location),
      links: list(p.links, newLink),
    },
    summary: str(o.summary),
    experience: list(o.experience, newExperience),
    education: list(o.education, newEducation),
    projects: list(o.projects, newProject),
    skills: list(o.skills, newSkillGroup),
    certifications: list(o.certifications, newCert),
    languages: list(o.languages, newLanguage),
    settings: {
      template: TEMPLATE_IDS.includes(s.template as TemplateId) ? (s.template as TemplateId) : "classic",
      accent,
      font: FONT_IDS.includes(s.font as FontId) ? (s.font as FontId) : "Helvetica",
      sectionOrder,
      hidden,
    },
  };
}
