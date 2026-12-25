import type { CVData, Cert, Education, Experience, Language, Link, Project, SectionKey, SkillGroup } from "../types/cv";
import { newCert, newEducation, newExperience, newLanguage, newLink, newProject, newSkillGroup, normalizeCV } from "./normalize";

/** Best-effort structure recovered from a CV's plain text. Only keys that were found are present. */
export interface ParsedCV {
  personal?: Partial<Omit<CVData["personal"], "links">> & { links?: Link[] };
  summary?: string;
  experience?: Experience[];
  education?: Education[];
  projects?: Project[];
  skills?: SkillGroup[];
  certifications?: Cert[];
  languages?: Language[];
}

// ---------- headings ----------
const HEADINGS: Record<SectionKey, string[]> = {
  summary: ["summary", "profile", "professional summary", "personal profile", "professional profile", "about", "about me", "objective", "career objective", "career summary", "personal statement", "executive summary"],
  experience: ["experience", "work experience", "professional experience", "work history", "employment", "employment history", "career history", "relevant experience", "professional background", "experience and employment"],
  education: ["education", "academic background", "qualifications", "education and training", "academic qualifications", "academics", "education and qualifications"],
  skills: ["skills", "technical skills", "core skills", "key skills", "core competencies", "competencies", "skills and abilities", "technologies", "tech stack", "skills and expertise", "areas of expertise", "tools and technologies"],
  projects: ["projects", "personal projects", "key projects", "selected projects", "side projects", "academic projects", "open source", "portfolio"],
  certifications: ["certifications", "certificates", "licenses and certifications", "certifications and licenses", "licences and certifications", "courses", "certifications and courses", "training"],
  languages: ["languages", "language skills", "spoken languages"],
};
const HEADING_LOOKUP = new Map<string, SectionKey>(
  (Object.entries(HEADINGS) as [SectionKey, string[]][]).flatMap(([k, names]) => names.map((n) => [n, k] as const))
);
const headingOf = (line: string): SectionKey | null => {
  if (line.length > 40) return null;
  const n = line
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return HEADING_LOOKUP.get(n) ?? null;
};

// ---------- dates ----------
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_RE = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const DATE_RE = `(?:${MONTH_RE}\\s+\\d{4}|\\d{1,2}[/.-]\\d{4}|\\d{4})`;
const END_RE = `(?:${DATE_RE}|present|current|now|today|ongoing)`;
const RANGE = new RegExp(`(${DATE_RE})\\s*(?:-|–|—|to|until)\\s*(${END_RE})`, "i");
const SINGLE = new RegExp(`(${DATE_RE})(?!.*${DATE_RE})`, "i");

export function toMonth(s: string): string {
  const v = s.trim().toLowerCase();
  let m = new RegExp(`^(${MONTH_RE})\\s+(\\d{4})$`).exec(v);
  if (m) return `${m[2]}-${String(MONTHS.indexOf(m[1].slice(0, 3)) + 1).padStart(2, "0")}`;
  m = /^(\d{1,2})[/.-](\d{4})$/.exec(v);
  if (m && +m[1] >= 1 && +m[1] <= 12) return `${m[2]}-${m[1].padStart(2, "0")}`;
  if (/^\d{4}$/.test(v)) return v;
  return "";
}

function takeRange(line: string): { rest: string; start: string; end: string; current: boolean } | null {
  const m = RANGE.exec(line);
  if (!m) return null;
  const isNow = /present|current|now|today|ongoing/i.test(m[2]);
  return {
    rest: cleanEdges(line.replace(m[0], " ")),
    start: toMonth(m[1]),
    end: isNow ? "" : toMonth(m[2]),
    current: isNow,
  };
}

// ---------- helpers ----------
const BULLET = /^\s*(?:[•\-*▪●◦‣·–]|\d+[.)])\s+/;
const isBullet = (l: string) => BULLET.test(l);
const stripBullet = (l: string) => l.replace(BULLET, "").trim();
const cleanEdges = (s: string) => s.replace(/^[\s,|•·–—-]+|[\s,|•·–—-]+$/g, "").replace(/\s{2,}/g, " ").trim();
const startsLower = (l: string) => /^[a-z(]/.test(l);
const endsSentence = (l: string) => /[.!?]$/.test(l.trim());
const splitList = (s: string) =>
  s
    .split(/[,;|•·]/)
    .map((x) => x.trim())
    .filter(Boolean);

/** "Role, Company" / "Role at Company" / "Role | Company" → [a, b] */
function splitPair(s: string): [string, string] {
  const at = s.split(/\s+(?:at|@)\s+/i);
  if (at.length >= 2) return [at[0].trim(), at.slice(1).join(" at ").trim()];
  const m = /\s*[|–—]\s*|,\s+|\s+-\s+/.exec(s);
  if (m && m.index > 0) return [s.slice(0, m.index).trim(), s.slice(m.index + m[0].length).trim()];
  return [s.trim(), ""];
}

// ---------- header ----------
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const URLISH = /^(?:https?:\/\/)?(?:www\.)?[\w-]+(?:\.[\w-]+)+(?:\/\S*)?$/i;
const digits = (s: string) => (s.match(/\d/g) ?? []).length;
const isPhone = (s: string) => /^\+?[\d(][\d\s().-]{5,}\d$/.test(s) && digits(s) >= 7;
const cleanUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
const linkLabel = (u: string) =>
  /linkedin\./i.test(u) ? "LinkedIn" : /github\./i.test(u) ? "GitHub" : /gitlab\./i.test(u) ? "GitLab" : /behance|dribbble/i.test(u) ? "Portfolio" : "Website";

function parseHeader(lines: string[]): ParsedCV["personal"] {
  const p: NonNullable<ParsedCV["personal"]> = {};
  const links: Link[] = [];
  const plain: string[] = [];
  for (const line of lines) {
    const segs = line.split(/\s*[|•·▪●]\s*|\s{3,}|\t/).map((s) => s.trim()).filter(Boolean);
    const contacty = segs.some((s) => EMAIL.test(s) || isPhone(s) || URLISH.test(s));
    if (!contacty && segs.length === 1) {
      plain.push(line.trim());
      continue;
    }
    for (const s of segs) {
      const e = EMAIL.exec(s);
      if (e && !p.email) p.email = e[0];
      else if (isPhone(s) && !p.phone) p.phone = s;
      else if (URLISH.test(s) && !EMAIL.test(s)) links.push(newLink({ label: linkLabel(s), url: cleanUrl(s) }));
      else if (!p.location && /[a-z]/i.test(s) && s.length < 60) p.location = s;
    }
  }
  const nameIdx = plain.findIndex((l) => /^[\p{L}][\p{L}'’. -]{1,60}$/u.test(l) && l.split(/\s+/).length <= 5);
  if (nameIdx >= 0) {
    p.name = plain[nameIdx];
    const t = plain[nameIdx + 1];
    if (t && t.length <= 80) p.title = t;
  }
  if (links.length) p.links = links;
  return Object.keys(p).length ? p : undefined;
}

// ---------- sections ----------
function parseExperience(lines: string[]): Experience[] {
  const out: Experience[] = [];
  let cur: Experience | null = null;
  let pending: string[] = [];
  let lastBullet = false;

  const make = (headers: string[], r: ReturnType<typeof takeRange>) => {
    const e = newExperience();
    if (r) Object.assign(e, { start: r.start, end: r.end, current: r.current });
    const main = r?.rest || headers.pop() || "";
    const [role, company] = splitPair(main);
    e.role = role;
    e.company = company || headers.shift() || "";
    if (headers.length) e.location = headers.join(", ");
    out.push(e);
    return e;
  };
  const absorb = (e: Experience, line: string) => {
    const r = takeRange(line);
    if (r) {
      Object.assign(e, { start: r.start, end: r.end, current: r.current });
      line = r.rest;
    }
    if (!line) return;
    const [a, b] = line.split(/\s+[·|•]\s+/);
    if (!e.company) {
      e.company = a.trim();
      if (b && !e.location) e.location = b.trim();
    } else if (!e.location) e.location = line;
  };

  for (const line of lines) {
    if (isBullet(line)) {
      if (!cur || (pending.length && cur.bullets.length)) {
        cur = make(pending, null);
      } else pending.forEach((l) => absorb(cur!, l));
      pending = [];
      cur.bullets.push(stripBullet(line));
      lastBullet = true;
      continue;
    }
    if (lastBullet && cur && startsLower(line) && !endsSentence(cur.bullets[cur.bullets.length - 1])) {
      cur.bullets[cur.bullets.length - 1] += " " + line.trim();
      continue;
    }
    const r = takeRange(line);
    if (r) {
      cur = make(r.rest ? [...pending] : pending, r);
      if (r.rest && pending.length && !cur.company) cur.company = pending[0];
      pending = [];
    } else if (cur && !cur.bullets.length && !lastBullet) {
      absorb(cur, line);
    } else {
      pending.push(line.trim());
    }
    lastBullet = false;
  }
  if (pending.length) make(pending, null);
  return out;
}

const DEGREE = /\b(b\.?\s?sc|b\.?\s?a|m\.?\s?sc|m\.?\s?a|mba|ph\.?\s?d|bachelor|master|doctor|diploma|degree|associate|certificate|a[- ]levels?|gcse|high school|hnd|b\.?eng|m\.?eng|llb|llm|b\.?s|m\.?s|b\.?tech|m\.?tech)\b/i;
const INSTITUTE = /(universit|college|school|institut|academy|polytechnic|conservatoire)/i;
const GRADE = /(gpa|grade|honou?rs|first class|2:1|2:2|distinction|cgpa|merit|summa|magna|cum laude)/i;

function parseEducation(lines: string[]): Education[] {
  const out: Education[] = [];
  let cur: Education | null = null;
  const fresh = (): Education => {
    cur = newEducation();
    out.push(cur);
    return cur;
  };
  for (const raw of lines) {
    let line = isBullet(raw) ? stripBullet(raw) : raw.trim();
    const r = takeRange(line) ?? (() => {
      const m = SINGLE.exec(line);
      return m && /^\d{4}$|[a-z]/i.test(m[1]) && toMonth(m[1]) ? { rest: cleanEdges(line.replace(m[0], " ")), start: "", end: toMonth(m[1]), current: false } : null;
    })();
    if (r) line = r.rest;
    const isDeg = DEGREE.test(line) && !INSTITUTE.test(line);
    const isInst = INSTITUTE.test(line);
    let e: Education = cur ?? fresh();
    if ((r && (e.start || e.end)) || (isDeg && e.degree) || (isInst && e.institute && !isDeg)) e = fresh();
    if (r) Object.assign(e, { start: r.start, end: r.end });
    if (!line) continue;
    if (DEGREE.test(line) && isInst) {
      const [a, b] = splitPair(line);
      if (INSTITUTE.test(a)) [e.institute, e.degree] = [a, b];
      else [e.degree, e.institute] = [a, b];
    } else if (isDeg && !e.degree) e.degree = line;
    else if (isInst && !e.institute) {
      const [a, b] = line.split(/\s+[·|•]\s+/);
      e.institute = a.trim();
      if (b) e.location = b.trim();
    }
    else if (GRADE.test(line) && !e.grade) e.grade = line;
    else if (!e.degree) e.degree = line;
    else if (!e.institute) e.institute = line;
    else e.details = e.details ? `${e.details} ${line}` : line;
  }
  return out;
}

/** A web address inside running text: needs a protocol, www, or a path (so "1.2k" and "Node.js" don't count). */
const findUrl = (line: string) =>
  line
    .split(/\s+/)
    .find((w) => /^(?:https?:\/\/|www\.)\S+$/i.test(w) || /^[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,}\/\S*$/i.test(w));

function parseProjects(lines: string[]): Project[] {
  const out: Project[] = [];
  let cur: Project | null = null;
  let lastBullet = false;
  for (const line of lines) {
    if (isBullet(line)) {
      if (!cur) out.push((cur = newProject()));
      cur.bullets.push(stripBullet(line));
      lastBullet = true;
      continue;
    }
    const prevText = cur ? (lastBullet ? cur.bullets[cur.bullets.length - 1] : cur.description) : "";
    if (cur && startsLower(line) && prevText && !endsSentence(prevText)) {
      if (lastBullet) cur.bullets[cur.bullets.length - 1] += " " + line.trim();
      else cur.description = `${cur.description} ${line.trim()}`.trim();
      continue;
    }
    lastBullet = false;
    const url = findUrl(line);
    // "Tech, Stack · github.com/x/y" directly under the name
    if (cur && !cur.description && !cur.bullets.length && !cur.tech && !cur.url && (url || /\s[·|•]\s/.test(line))) {
      for (const part of line.split(/\s+[·|•]\s+/)) {
        const u = findUrl(part);
        if (u && !cur.url) cur.url = cleanUrl(u);
        else if (part.trim()) cur.tech = cur.tech ? `${cur.tech}, ${part.trim()}` : part.trim();
      }
      continue;
    }
    const looksLikeName = line.split(/\s+/).length <= 6 && !/[.!?]$/.test(line.trim());
    if (!cur || ((cur.bullets.length || cur.description) && looksLikeName)) {
      cur = newProject();
      const rest = cleanEdges(url ? line.replace(url, " ") : line);
      const [name, tech] = rest.split(/\s+[|–—-]\s+/);
      Object.assign(cur, { name: (name ?? "").trim(), tech: (tech ?? "").trim(), url: url ? cleanUrl(url) : "" });
      out.push(cur);
    } else {
      cur.description = cur.description ? `${cur.description} ${line.trim()}` : line.trim();
    }
  }
  return out;
}

function parseSkills(lines: string[]): SkillGroup[] {
  const groups: SkillGroup[] = [];
  let general: SkillGroup | null = null;
  for (const raw of lines) {
    const line = isBullet(raw) ? stripBullet(raw) : raw.trim();
    const m = /^([^:,;]{1,40}):\s*(.+)$/.exec(line);
    if (m) groups.push(newSkillGroup({ name: m[1].trim(), items: splitList(m[2]) }));
    else {
      if (!general) groups.push((general = newSkillGroup({ name: "" })));
      general.items.push(...splitList(line));
    }
  }
  return groups.filter((g) => g.items.length);
}

function parseCerts(lines: string[]): Cert[] {
  const out: Cert[] = [];
  for (const raw of lines) {
    const bullet = isBullet(raw);
    let line = bullet ? stripBullet(raw) : raw.trim();
    let date = "";
    const m = SINGLE.exec(line);
    if (m && toMonth(m[1])) {
      date = toMonth(m[1]);
      line = cleanEdges(line.replace(m[0], " "));
    }
    const prev = out[out.length - 1];
    // An undated, unbulleted line right under a certificate with no issuer is that issuer.
    if (prev && !prev.issuer && !bullet && !date && line) {
      prev.issuer = line;
      continue;
    }
    const [name, issuer] = line.split(/\s+[|–—-]\s+|,\s+/);
    out.push(newCert({ name: (name ?? "").trim(), issuer: (issuer ?? "").trim(), date }));
  }
  return out.filter((c) => c.name);
}

function parseLanguages(lines: string[]): Language[] {
  return lines
    .flatMap((l) => splitList(isBullet(l) ? stripBullet(l) : l))
    .map((s) => {
      const p = /^(.+?)\s*\((.+)\)$/.exec(s);
      if (p) return newLanguage({ name: p[1].trim(), level: p[2].trim() });
      const [name, level] = s.split(/\s+[-–—:]\s+|:\s*/);
      return newLanguage({ name: (name ?? "").trim(), level: (level ?? "").trim() });
    })
    .filter((l) => l.name);
}

export function parseCVText(text: string): ParsedCV {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+$/, ""))
    .filter((l) => l.trim());
  if (!lines.length) return {};

  const header: string[] = [];
  const blocks = new Map<SectionKey, string[]>();
  let current: SectionKey | null = null;
  for (const line of lines) {
    const h = headingOf(line.trim());
    if (h) {
      current = h;
      if (!blocks.has(h)) blocks.set(h, []);
      continue;
    }
    if (current) blocks.get(current)!.push(line.trim());
    else header.push(line.trim());
  }

  const out: ParsedCV = {};
  const personal = parseHeader(header);
  if (personal) out.personal = personal;
  const get = (k: SectionKey) => blocks.get(k) ?? [];
  if (get("summary").length) out.summary = get("summary").join(" ").replace(/\s+/g, " ").trim();
  const exp = parseExperience(get("experience"));
  if (exp.length) out.experience = exp;
  const edu = parseEducation(get("education"));
  if (edu.length) out.education = edu;
  const proj = parseProjects(get("projects"));
  if (proj.length) out.projects = proj;
  const skills = parseSkills(get("skills"));
  if (skills.length) out.skills = skills;
  const certs = parseCerts(get("certifications"));
  if (certs.length) out.certifications = certs;
  const langs = parseLanguages(get("languages"));
  if (langs.length) out.languages = langs;
  return out;
}

/** Combine parsed data with the current CV. "replace" keeps only design settings; "merge" fills blanks and appends lists. */
export function mergeCV(base: CVData, parsed: ParsedCV, mode: "replace" | "merge"): CVData {
  if (mode === "replace") return normalizeCV({ ...parsed, settings: base.settings });
  const out = structuredClone(base);
  const pp = parsed.personal ?? {};
  for (const k of ["name", "title", "email", "phone", "location"] as const) {
    if (!out.personal[k].trim() && pp[k]) out.personal[k] = pp[k]!;
  }
  for (const l of pp.links ?? []) {
    if (!out.personal.links.some((x) => cleanUrl(x.url).toLowerCase() === l.url.toLowerCase())) out.personal.links.push(l);
  }
  if (!out.summary.trim() && parsed.summary) out.summary = parsed.summary;
  out.experience.push(...(parsed.experience ?? []));
  out.education.push(...(parsed.education ?? []));
  out.projects.push(...(parsed.projects ?? []));
  out.certifications.push(...(parsed.certifications ?? []));
  out.languages.push(...(parsed.languages ?? []).filter((l) => !out.languages.some((x) => x.name.toLowerCase() === l.name.toLowerCase())));
  for (const g of parsed.skills ?? []) {
    const same = out.skills.find((x) => x.name.toLowerCase() === g.name.toLowerCase());
    if (same) {
      const have = new Set(same.items.map((i) => i.toLowerCase()));
      same.items.push(...g.items.filter((i) => !have.has(i.toLowerCase())));
    } else out.skills.push(g);
  }
  return normalizeCV(out);
}
