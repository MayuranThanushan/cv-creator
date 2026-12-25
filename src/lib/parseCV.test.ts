import { describe, it, expect } from "vitest";
import { mergeCV, parseCVText, toMonth } from "./parseCV";
import { normalizeCV } from "./normalize";
import { sampleCV } from "./sample";

const CV = `Jane Doe
Software Engineer
jane@x.com | +1 555 0100 | github.com/jane | Austin, TX
SUMMARY
Engineer with 6 years of experience
building web apps.
EXPERIENCE
Senior Dev, Acme  Jan 2020 - Present
• Built X
• Led a team of 4 engineers and shipped the new
billing system
Developer at Globex  03/2017 – 12/2019
- Maintained Y
EDUCATION
BSc Computer Science
University of Texas  2013 - 2017
GPA 3.8
SKILLS
React, TypeScript; Node
Languages: Python, Go
CERTIFICATIONS
AWS Solutions Architect - Amazon 2022
LANGUAGES
English (Native), Spanish - Fluent`;

describe("toMonth", () => {
  it("converts common date formats", () => {
    expect(toMonth("Jan 2020")).toBe("2020-01");
    expect(toMonth("September 2018")).toBe("2018-09");
    expect(toMonth("03/2017")).toBe("2017-03");
    expect(toMonth("2015")).toBe("2015");
    expect(toMonth("nonsense")).toBe("");
  });
});

describe("parseCVText", () => {
  it("returns an empty object for empty text", () => {
    expect(parseCVText("")).toEqual({});
    expect(parseCVText("   \n  ")).toEqual({});
  });

  const r = parseCVText(CV);

  it("reads the header", () => {
    expect(r.personal?.name).toBe("Jane Doe");
    expect(r.personal?.title).toBe("Software Engineer");
    expect(r.personal?.email).toBe("jane@x.com");
    expect(r.personal?.phone).toBe("+1 555 0100");
    expect(r.personal?.location).toBe("Austin, TX");
    expect(r.personal?.links?.map((l) => l.url)).toEqual(["github.com/jane"]);
    expect(r.personal?.links?.[0].label).toBe("GitHub");
  });

  it("joins summary lines", () => {
    expect(r.summary).toBe("Engineer with 6 years of experience building web apps.");
  });

  it("parses experience entries with dates and bullets", () => {
    expect(r.experience).toHaveLength(2);
    const [a, b] = r.experience!;
    expect(a.role).toBe("Senior Dev");
    expect(a.company).toBe("Acme");
    expect(a.start).toBe("2020-01");
    expect(a.current).toBe(true);
    expect(a.bullets).toEqual(["Built X", "Led a team of 4 engineers and shipped the new billing system"]);
    expect(b.role).toBe("Developer");
    expect(b.company).toBe("Globex");
    expect(b.start).toBe("2017-03");
    expect(b.end).toBe("2019-12");
    expect(b.current).toBe(false);
    expect(b.bullets).toEqual(["Maintained Y"]);
  });

  it("parses education", () => {
    expect(r.education).toHaveLength(1);
    const e = r.education![0];
    expect(e.degree).toBe("BSc Computer Science");
    expect(e.institute).toBe("University of Texas");
    expect(e.start).toBe("2013");
    expect(e.end).toBe("2017");
    expect(e.grade).toBe("GPA 3.8");
  });

  it("splits skills on commas and semicolons, honouring 'Group: items'", () => {
    expect(r.skills?.[0].items).toEqual(["React", "TypeScript", "Node"]);
    expect(r.skills?.[1]).toMatchObject({ name: "Languages", items: ["Python", "Go"] });
  });

  it("parses certifications and languages", () => {
    expect(r.certifications?.[0]).toMatchObject({ name: "AWS Solutions Architect", issuer: "Amazon", date: "2022" });
    expect(r.languages?.map((l) => [l.name, l.level])).toEqual([
      ["English", "Native"],
      ["Spanish", "Fluent"],
    ]);
  });

  it("recognises heading variants case-insensitively", () => {
    const x = parseCVText("A Person\nWork History\nDev at Co 2020 - 2021\n• Did it\nTechnical Skills\nGo, Rust");
    expect(x.experience?.[0].company).toBe("Co");
    expect(x.skills?.[0].items).toEqual(["Go", "Rust"]);
    const y = parseCVText("A Person\nProfessional Experience\nDev at Co 2020 - 2021");
    expect(y.experience?.[0].role).toBe("Dev");
  });

  it("does not treat a long sentence containing 'experience' as a heading", () => {
    const x = parseCVText("A Person\nSUMMARY\nI have experience in many fields of work");
    expect(x.summary).toBe("I have experience in many fields of work");
    expect(x.experience).toBeUndefined();
  });
});

describe("parseCVText projects", () => {
  it("reads name, 'tech · url' line and a description containing numbers like 1.2k", () => {
    const x = parseCVText(
      "A Person\nProjects\na11y-lint\nTypeScript, Node.js · github.com/alex/a11y-lint\nOpen-source accessibility linter for JSX with 1.2k GitHub stars.\nweather-app\nA tiny app.\n• 500 users"
    );
    expect(x.projects).toHaveLength(2);
    expect(x.projects?.[0]).toMatchObject({
      name: "a11y-lint",
      tech: "TypeScript, Node.js",
      url: "github.com/alex/a11y-lint",
      description: "Open-source accessibility linter for JSX with 1.2k GitHub stars.",
    });
    expect(x.projects?.[1]).toMatchObject({ name: "weather-app", description: "A tiny app.", bullets: ["500 users"] });
  });
});

describe("mergeCV", () => {
  const parsed = parseCVText(CV);

  it("replace keeps the user's design settings", () => {
    const base = structuredClone(sampleCV);
    base.settings.template = "modern";
    const out = mergeCV(base, parsed, "replace");
    expect(out.personal.name).toBe("Jane Doe");
    expect(out.experience).toHaveLength(2);
    expect(out.settings.template).toBe("modern");
  });

  it("merge fills only empty fields and appends lists", () => {
    const base = normalizeCV({ personal: { name: "Kept Name" }, experience: [{ role: "Existing" }] });
    const out = mergeCV(base, parsed, "merge");
    expect(out.personal.name).toBe("Kept Name");
    expect(out.personal.email).toBe("jane@x.com");
    expect(out.experience.map((e) => e.role)).toEqual(["Existing", "Senior Dev", "Developer"]);
  });
});
