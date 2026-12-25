export type SectionKey =
  | "summary"
  | "experience"
  | "education"
  | "projects"
  | "skills"
  | "certifications"
  | "languages";

export type TemplateId = "classic" | "modern" | "minimal" | "compact" | "executive";
export type FontId = "Helvetica" | "Times-Roman" | "Courier";

export interface Link {
  id: string;
  label: string;
  url: string;
}

export interface Experience {
  id: string;
  role: string;
  company: string;
  location: string;
  /** "YYYY-MM" or free text */
  start: string;
  end: string;
  current: boolean;
  bullets: string[];
}

export interface Education {
  id: string;
  degree: string;
  institute: string;
  location: string;
  start: string;
  end: string;
  grade: string;
  details: string;
}

export interface Project {
  id: string;
  name: string;
  url: string;
  tech: string;
  description: string;
  bullets: string[];
}

export interface SkillGroup {
  id: string;
  name: string;
  items: string[];
}

export interface Cert {
  id: string;
  name: string;
  issuer: string;
  date: string;
}

export interface Language {
  id: string;
  name: string;
  level: string;
}

export interface Settings {
  template: TemplateId;
  accent: string;
  font: FontId;
  sectionOrder: SectionKey[];
  hidden: SectionKey[];
}

export interface CVData {
  personal: {
    name: string;
    title: string;
    email: string;
    phone: string;
    location: string;
    links: Link[];
  };
  summary: string;
  experience: Experience[];
  education: Education[];
  projects: Project[];
  skills: SkillGroup[];
  certifications: Cert[];
  languages: Language[];
  settings: Settings;
}
