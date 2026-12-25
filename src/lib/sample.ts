import type { CVData } from "../types/cv";
import { DEFAULT_ACCENT, SECTION_KEYS } from "./normalize";

/** Fictional demo data used by "Try with sample data". */
export const sampleCV: CVData = {
  personal: {
    name: "Alex Morgan",
    title: "Senior Frontend Engineer",
    email: "alex.morgan@example.com",
    phone: "+44 20 7946 0958",
    location: "London, UK",
    links: [
      { id: "l1", label: "LinkedIn", url: "linkedin.com/in/alexmorgan" },
      { id: "l2", label: "GitHub", url: "github.com/alexmorgan" },
    ],
  },
  summary:
    "Frontend engineer with 7+ years building fast, accessible web apps in React and TypeScript. Led migrations that cut load times by 40% and mentored teams of up to 6 engineers.",
  experience: [
    {
      id: "e1",
      role: "Senior Frontend Engineer",
      company: "Brightline Analytics",
      location: "London, UK",
      start: "2021-03",
      end: "",
      current: true,
      bullets: [
        "Led the rewrite of the reporting dashboard in React 18, reducing time-to-interactive by 40%.",
        "Introduced a shared design system used by 4 product teams and 30+ engineers.",
        "Mentored 6 engineers through structured code review and pairing sessions.",
      ],
    },
    {
      id: "e2",
      role: "Frontend Developer",
      company: "Northwind Retail",
      location: "Manchester, UK",
      start: "2018-01",
      end: "2021-02",
      current: false,
      bullets: [
        "Built the checkout flow serving 2M monthly users with a 99.9% success rate.",
        "Cut bundle size by 35% through code splitting and dependency audits.",
      ],
    },
  ],
  education: [
    {
      id: "ed1",
      degree: "BSc Computer Science",
      institute: "University of Leeds",
      location: "Leeds, UK",
      start: "2014-09",
      end: "2017-06",
      grade: "First Class Honours",
      details: "",
    },
  ],
  projects: [
    {
      id: "p1",
      name: "a11y-lint",
      url: "github.com/alexmorgan/a11y-lint",
      tech: "TypeScript, Node.js",
      description: "Open-source accessibility linter for JSX with 1.2k GitHub stars.",
      bullets: [],
    },
  ],
  skills: [
    { id: "s1", name: "Languages", items: ["TypeScript", "JavaScript", "HTML", "CSS"] },
    { id: "s2", name: "Frameworks", items: ["React", "Next.js", "Node.js", "Tailwind CSS"] },
    { id: "s3", name: "Tools", items: ["Git", "Vite", "Jest", "Playwright", "Figma"] },
  ],
  certifications: [{ id: "c1", name: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services", date: "2023-05" }],
  languages: [
    { id: "la1", name: "English", level: "Native" },
    { id: "la2", name: "Spanish", level: "Professional working" },
  ],
  settings: {
    template: "classic",
    accent: DEFAULT_ACCENT,
    font: "Helvetica",
    sectionOrder: [...SECTION_KEYS],
    hidden: [],
  },
};
