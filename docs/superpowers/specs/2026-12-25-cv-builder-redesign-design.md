# CV Builder Redesign — Design

## Intent
A private, browser-only CV builder with top-notch UX. Users enter details in a friendly UI
(or import them), pick an ATS-friendly design, and download PDF / DOCX / TXT. No server, no account,
nothing stored anywhere except (optionally) their own browser.

## Goals
- Every field the user enters appears in preview AND exports (fixes current data loss: dates, bullets).
- Preview matches the PDF (same layout model per template).
- Import: existing CV PDF (client-side text extraction + heuristic parsing) and GitHub username (public repos → Projects).
- 5 ATS-safe single-column templates, accent colour + font choice.
- ATS checker with score and actionable hints.
- Export PDF, DOCX (editable), TXT, JSON (save/load file).
- Autosave to localStorage only, with "Wipe my data".
- Polished modern UI: responsive, dark mode, keyboard accessible, toasts, empty states.

## Non-goals
- LinkedIn URL scraping (blocked by LinkedIn; not possible client-side).
- Accounts, cloud sync, AI writing.
- Multi-column / graphic templates (hurt ATS parsing).

## Anti-goals
- Any network call carrying CV data. Only outbound call: GitHub public API with the username.
- PDF output that ATS can't parse (images, text as outlines, tables).

## Approaches considered
1. **Patch the existing stepper** — cheapest, but stepper + 3 divergent layouts is the root problem.
2. **Section-based builder, one data model, per-template renderers for HTML preview and react-pdf** (picked).
   Preview renders the actual PDF blob in an iframe (debounced) so it is pixel-identical to download.
3. Print-to-PDF via browser — exact but inconsistent across browsers, filenames, margins. Rejected.

## Decisions
- Stack stays: React 19 + Vite + Zustand + Tailwind v4 + @react-pdf/renderer + docx.
- Add: `pdfjs-dist` (PDF import), `zustand/middleware` persist, `lucide-react` icons, `@dnd-kit` for reorder.
- Data model gains: ids on entries, projects, languages, links (generic), section visibility/order,
  template settings (id, accent, font).
- Live preview = react-pdf `BlobProvider`-style debounced render of the selected template into an `<iframe>`;
  fallback message while rendering.
- Templates defined once as react-pdf components with shared section primitives; DOCX built from the
  same normalized section list.
- PDF import: pdfjs text items → lines → section detection by heading keywords → best-effort fields; user
  reviews result (shown as a diff/confirmation dialog: replace vs merge).
- GitHub import: `GET api.github.com/users/:u` and `/users/:u/repos?sort=updated&per_page=100`,
  non-fork, top by stars/recency, user picks which to add.

## Left to builder
Visual details, copy, exact heuristics, ATS rule wording.
