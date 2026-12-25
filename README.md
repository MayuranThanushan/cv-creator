# CV Creator

A free, private CV builder that runs entirely in the browser. Fill in a friendly form, or import your old CV or your GitHub projects, pick an ATS-friendly design, and download PDF, Word or plain text.

**Nothing is uploaded.** Your CV is autosaved only in this browser's local storage, and **Wipe my data** removes it. The one network request the app makes is to GitHub's public API, and only when you choose to import from GitHub. Only the username is sent.

## Features

- **Section-based editor:** personal details, summary, experience, education, skills, projects, certifications and languages. Drag to reorder entries, duplicate them, and delete with undo.
- **Smart inputs:** in the bullet editor, Enter starts a new bullet and pasting a list splits it into bullets. The skills field turns pasted text into tags. Month/year pickers work the same in every browser.
- **Live preview that matches the download:** the preview draws the actual PDF, so what you see is what you get.
- **Five ATS-safe templates:** Classic, Modern, Minimal, Compact and Executive. All are single column with real, selectable text. Choose an accent colour, a font (sans, serif or mono), and the order and visibility of sections.
- **ATS check:** a live score with clickable suggestions, such as missing contact details, bullets without numbers, weak verbs, or a summary that is too long.
- **Import:**
  - **Old CV (PDF):** text is extracted in the browser with pdf.js and sorted into sections. Review the result, then choose *Replace* or *Add to my CV*.
  - **GitHub:** pick from your public repositories, ranked by stars and recent activity; forks and archived repos are skipped.
  - **Saved file (.json):** pick up where you left off on any device.
- **Export:** PDF, editable DOCX (real Word bullets), plain text for job portals, and a JSON save file.
- **UX:** responsive, with Edit and Preview tabs on mobile, dark mode, keyboard-accessible menus and dialogs, and reduced-motion support.

## Development

```bash
npm install
npm run dev       # start the dev server
npm test          # run the unit tests (Vitest)
npm run build     # type-check and build for production
npm run lint
```

Stack: React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, @react-pdf/renderer, docx, pdfjs-dist, dnd-kit.

### Project layout

```
src/
  types/cv.ts            CV data model
  lib/                   pure logic, all unit-tested
    normalize.ts         defaults and migration of saved data
    sections.ts          shared section model used by every export
    ats.ts               ATS checker
    parseCV.ts           CV text → structured data
    github.ts            GitHub API client and repo → project mapping
    progress.ts          section completeness
    jsonFile.ts          save/load files
  pdf/                   react-pdf templates and renderer
  export/                DOCX, TXT, download helper
  import/pdfText.ts      PDF → text lines (pdf.js)
  store/                 Zustand stores (CV, UI, toasts, undo)
  components/            UI: layout, editors, preview, import, export, ats, ui
```
