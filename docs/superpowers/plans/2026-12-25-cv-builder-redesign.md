# CV Builder Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the stepper prototype into a private, polished, section-based CV builder with PDF/GitHub import, 5 ATS-safe templates, ATS checker, and PDF/DOCX/TXT/JSON export.

**Architecture:** One normalized `CVData` model in a persisted Zustand store. Each template is a react-pdf component; the live preview renders the same PDF into an iframe (debounced), so preview == download. DOCX/TXT are generated from a shared `toSections(data)` list. Pure logic (parsers, checker, mappers) lives in `src/lib/` with Vitest tests.

**Tech Stack:** React 19, Vite 7, TypeScript, Zustand 5 (persist), Tailwind v4, @react-pdf/renderer, docx, pdfjs-dist, lucide-react, @dnd-kit/sortable, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-25-cv-builder-redesign-design.md`

## Global Constraints
- No network calls carrying CV data. Only outbound: `https://api.github.com/users/{username}` and `/users/{username}/repos?sort=updated&per_page=100`.
- Templates single-column, real text, no tables/images in PDF or DOCX.
- Persist only to `localStorage` key `cv-creator:v1`; "Wipe my data" clears it and resets state.
- `npm run build` and `npx vitest run` must pass after every task.

## Review Focus
- Empty CV (fresh start): preview/export must not crash or show stray separators/"undefined". → Task 3 test `toSections(empty)` returns `[]`-ish header only; Task 2 export test on empty data.
- Scanned/image-only PDF import (no text layer): show "couldn't read text" toast, don't wipe data. → Task 5 test `parseCVText("")` returns empty partial.
- GitHub user not found / rate limited (404/403): friendly error, no partial state. → Task 6 test mapping errors.
- Old persisted state shape (from earlier versions / corrupt JSON import): migrate or reject safely. → Task 1 test `normalizeCV({})` fills defaults; Task 7 JSON import rejects invalid.
- Very long content (2+ pages): PDF must paginate with section headings not orphaned (`wrap`/`minPresenceAhead`). → manual check in Task 3.

---

### Task 1: Data model, store, test harness

**Files:**
- Modify: `src/types/cv.ts`, `src/store/cvStore.ts`, `package.json`, `vite.config.ts`
- Create: `src/lib/normalize.ts`, `src/lib/sample.ts`, `src/lib/normalize.test.ts`
- Delete: `src/App.css`, `src/components/steps/*`, `src/components/common/{Stepper,Toggle}.tsx`, `src/components/preview/ATSPreview.tsx`, `src/components/templates/*`, `tailwind.config.js`

**Interfaces — Produces:**
- `CVData { personal:{name,title,email,phone,location,links: Link[]}, summary, experience: Experience[], education: Education[], projects: Project[], skills: SkillGroup[], certifications: Cert[], languages: Language[], settings: { template: TemplateId, accent: string, font: FontId, sectionOrder: SectionKey[], hidden: SectionKey[] } }`
- `Link{id,label,url}`, `Experience{id,role,company,location,start,end,current:boolean,bullets:string[]}`, `Education{id,degree,institute,location,start,end,grade,details}`, `Project{id,name,url,tech,description,bullets:string[]}`, `SkillGroup{id,name,items:string[]}`, `Cert{id,name,issuer,date}`, `Language{id,name,level}`
- `SectionKey = 'summary'|'experience'|'education'|'projects'|'skills'|'certifications'|'languages'`; `TemplateId = 'classic'|'modern'|'minimal'|'compact'|'executive'`; `FontId = 'Helvetica'|'Times-Roman'|'Courier'` (react-pdf built-ins → ATS-safe embedded text)
- `uid(): string`, `emptyCV(): CVData`, `normalizeCV(input: unknown): CVData`, `sampleCV: CVData`
- Store `useCV`: `data`, `set(fn: (d: CVData) => void)` (immer-style via structuredClone), `replace(d: CVData)`, `reset()`, plus UI state `activeSection`, `view: 'landing'|'builder'`; persisted with `persist` (name `cv-creator:v1`, `merge` through `normalizeCV`).

- [ ] Step 1: `npm i pdfjs-dist lucide-react @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities` and `npm i -D vitest`; add `"test": "vitest run"`.
- [ ] Step 2: Tests: `normalizeCV({})` deep-equals `emptyCV()` minus ids; `normalizeCV({personal:{name:'A'}, experience:[{role:'x'}]})` keeps name, fills `bullets: []`, assigns `id`; `normalizeCV('garbage')` returns empty CV; unknown `settings.template` falls back to `'classic'`.
- [ ] Step 3: Run → FAIL. Implement. Run → PASS.
- [ ] Step 4: Commit.

### Task 2: Shared section model + TXT/DOCX export

**Files:** Create `src/lib/sections.ts`, `src/lib/sections.test.ts`, `src/export/txt.ts`, `src/export/docx.ts`, `src/export/download.ts`; delete `src/export/exportDOCX.ts`.

**Interfaces — Produces:**
- `formatRange(start, end, current): string` → `"Jan 2022 – Present"` style; `""` when both empty.
- `contactLine(data): string[]` (non-empty parts only).
- `toSections(data): Section[]` where `Section = { key: SectionKey; title: string; items: SectionItem[] }`, `SectionItem = { heading?: string; sub?: string; meta?: string; text?: string; bullets?: string[] }`; respects `sectionOrder`, skips hidden and empty sections, trims empty bullets.
- `toPlainText(data): string`; `buildDocx(data): Promise<Blob>`; `downloadBlob(blob, filename)`; `fileBaseName(data)` → `"Jane_Doe_CV"` or `"CV"`.

- [ ] Step 1: Tests: empty CV → `toSections` `[]`; experience with blank bullet `""` dropped; hidden `projects` excluded; order follows `sectionOrder`; `formatRange('2020-01','',true)` === `'Jan 2020 – Present'`; `toPlainText(empty)` contains no `"undefined"` and no `" • "` dangling; `fileBaseName` sanitizes `"Jané O'Neil"` → `Jane_ONeil_CV`.
- [ ] Step 2: FAIL → implement (DOCX: headings as HEADING_2, bullets via `bullet:{level:0}` numbering, font from settings mapped to Arial/Times New Roman/Courier New) → PASS.
- [ ] Step 3: Commit.

### Task 3: PDF templates + preview

**Files:** Create `src/pdf/templates.tsx` (5 templates sharing primitives), `src/pdf/render.ts` (`renderPDF(data): Promise<Blob>`), `src/components/preview/PdfPreview.tsx`; delete `src/export/exportPDF.tsx`, `LivePreview.tsx`.

**Interfaces:** Consumes `toSections`, `contactLine`. Produces `TEMPLATES: {id: TemplateId; name: string; description: string}[]`, `CVDocument({data})`, `renderPDF`.

- [ ] Step 1: Implement templates (A4, 40pt margins; heading `minPresenceAhead={40}`; item views `wrap={false}` when short). Variation via header layout, rule styles, accent usage, density (compact = 9.5pt).
- [ ] Step 2: `PdfPreview`: debounce 400 ms, render blob → object URL in `<iframe>` with `#toolbar=0&view=FitH`, revoke old URLs, keep previous frame visible while rendering with a subtle spinner; on mobile, preview opens in a sheet.
- [ ] Step 3: Manual: sample CV + 3x experience duplicates → 2 pages, no orphaned headings. Build passes. Commit.

### Task 4: Builder UI shell + editors

**Files:** Create `src/components/ui/*` (Button, Input, Textarea, Field, Card, Toast, Dialog, IconButton), `src/components/layout/{Header,Landing,Builder,Sidebar}.tsx`, `src/components/editors/{Profile,Summary,Experience,Education,Projects,Skills,Certifications,Languages,Design}.tsx`, `src/components/editors/SortableList.tsx`, `src/components/editors/BulletList.tsx`; rewrite `src/App.tsx`, `src/index.css`, `index.html`.

- [ ] Step 1: Design tokens in `index.css` via `@theme` (brand indigo, neutral slate, radius, shadows), `@custom-variant dark`, Inter font; dark mode toggle stored in localStorage.
- [ ] Step 2: Landing: hero, privacy pledge, cards Start fresh / Import PDF / Import GitHub / Try sample / Open saved file.
- [ ] Step 3: Builder: 3-zone desktop layout (section nav w/ completion dots | editor | preview), mobile tabs Edit/Preview. Collapsible entry cards with drag reorder, duplicate, delete (undo toast). Bullet editor: Enter adds bullet, Backspace on empty removes. Month inputs for dates + "Current" checkbox. Skills as chips grouped. Design panel: template gallery, accent swatches, font, section order/visibility.
- [ ] Step 4: Build passes; manual walk-through. Commit.

### Task 5: PDF import

**Files:** Create `src/lib/parseCV.ts`, `src/lib/parseCV.test.ts`, `src/import/pdfText.ts`, `src/components/import/ImportDialog.tsx`.

**Interfaces:** `extractPdfText(file: File): Promise<string>` (pdfjs, worker via `?url`, lines grouped by y); `parseCVText(text: string): Partial<CVData>`; `mergeCV(base, partial, mode:'replace'|'merge'): CVData`.

- [ ] Step 1: Tests: `parseCVText("")` → `{}`; sample text with `Jane Doe\nSoftware Engineer\njane@x.com | +1 555 0100 | github.com/jane\nEXPERIENCE\nSenior Dev, Acme  Jan 2020 - Present\n• Built X` → name, title, email, phone, link `github.com/jane`, one experience with bullet "Built X", `current: true`; `SKILLS\nReact, TypeScript; Node` → skills items `['React','TypeScript','Node']`; headings case-insensitive incl. "Work History", "Professional Experience", "Technical Skills".
- [ ] Step 2: FAIL → implement → PASS. Dialog shows parsed summary counts, Replace / Merge, and a "scanned PDF" message when text empty.
- [ ] Step 3: Commit.

### Task 6: GitHub import

**Files:** Create `src/lib/github.ts`, `src/lib/github.test.ts`, `src/components/import/GitHubDialog.tsx`.

**Interfaces:** `parseGitHubInput(s): string|null` (accepts `user`, `@user`, `https://github.com/user/...`); `fetchGitHub(username, fetchFn=fetch): Promise<{profile, repos}>` throws `GitHubError` with `kind: 'not_found'|'rate_limited'|'network'`; `reposToProjects(repos): Project[]` (skip forks/archived, sort stars desc then pushed_at desc, tech from `language` + topics).

- [ ] Step 1: Tests with stub fetch: 404 → `not_found`; 403 with `x-ratelimit-remaining: 0` → `rate_limited`; forks filtered; `parseGitHubInput('https://github.com/octo/repo')` → `'octo'`; invalid `'a b'` → null.
- [ ] Step 2: FAIL → implement → PASS. Dialog: input, repo checklist (top 6 preselected), also offers profile name/bio/blog/location fill-in-blanks-only + GitHub link.
- [ ] Step 3: Commit.

### Task 7: ATS checker, export menu, JSON save/load, privacy

**Files:** Create `src/lib/ats.ts`, `src/lib/ats.test.ts`, `src/components/ats/AtsPanel.tsx`, `src/components/export/ExportMenu.tsx`, `src/lib/jsonFile.ts`.

**Interfaces:** `checkATS(data): { score: number; issues: {id, level:'error'|'warn'|'tip', message, section: SectionKey|'personal'}[] }`; `exportJSON(data): Blob`; `importJSON(text): CVData` (throws on invalid JSON / missing `personal`).

- [ ] Step 1: Tests: empty CV score < 20 with error `missing-name`, `missing-email`; sample CV score ≥ 80; bullet without digits → tip `quantify`; summary > 600 chars → warn; invalid email → error; `importJSON('{}')` throws; `importJSON(JSON.stringify(sampleCV))` round-trips.
- [ ] Step 2: FAIL → implement → PASS. Panel: score ring, clickable issues jump to section. Export menu: PDF, DOCX, TXT, Save file (.json), with loading states and toasts. Header: "Wipe my data" with confirm dialog.
- [ ] Step 3: Update README (what it is, privacy, run/build). Commit.
