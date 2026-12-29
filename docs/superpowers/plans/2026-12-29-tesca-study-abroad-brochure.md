# TESCA Study Abroad Brochure Implementation Plan

> **For agentic workers:** Executing inline natively for speed and cohesion across a single 32-page HTML-to-PDF deliverable.

**Goal:** Build one crisp, 32-page A4 HTML-to-PDF brochure (`partner-kit/TESCA-Study-Abroad-Brochure.pdf`) introducing TESCA's company & expertise first, followed by 2-page visual country process & quick-facts guides for all 13 study destinations, written in the simplest possible English.

**Architecture:** Clean data-driven Node.js generator (`scripts/build-study-abroad-brochure.mjs`) combining structured plain-English country data + inline Lucide-style SVG icons + inline crisp SVG country flags + local landmark photography (`partner-kit/assets/landmarks/`) into a single self-contained HTML file (`partner-kit/study-abroad-brochure.html`), then exported via headless Google Chrome (or Edge fallback) to `partner-kit/TESCA-Study-Abroad-Brochure.pdf`.

**Tech Stack:** Node.js (ESM), HTML5 + Print CSS (`@page` A4 portrait), inline SVG icons & flags, headless Chrome `--print-to-pdf`, Python `pypdf`/`fitz` for page-count & raster verification.

**Spec:** `docs/superpowers/specs/2026-12-29-tesca-study-abroad-brochure-design.md`

## Global Constraints
- Single 32-page A4 portrait PDF (`210mm × 297mm`, multiple of 4, zero overflow/blank pages).
- Simplest English words, max 12–14 words per sentence, explain every acronym once in brackets.
- Airy layout with low text density per page; subtle 5% watermark on white interior pages, 8% white watermark on dark cover/back cover.
- Consistent TESCA brand system (`#0B253A` navy, `#006B6B` teal, `#F08A00` orange, `Playfair Display` + `Plus Jakarta Sans` + `Inter`) paired with subtle per-country accent colors.
- Do NOT modify existing `partner-kit/country brochure.pdf`, `partner-kit/brochure.html`, `partner-kit/TESCA-Partnership-Brochure.pdf`, or any Astro website pages.
- Target PDF size under ~12 MB (lighter and sharper than the old 15 MB flattened PDF).

## Review Focus
- Overflow / extra blank pages if any country step list or university grid exceeds `297mm`.
- Broken offline images or emoji squares if external URLs or Unicode flag emojis are used (use local files + inline SVG flags/icons only).
- Inaccurate landmark imagery from image generation (inspect every generated photo before embedding).
- Conflicting tuition/living cost figures across repo sources (reconcile as approximate ranges and list a fact-check table for TESCA).
- Watermark hurting text contrast on light or dark backgrounds (keep 5% opacity on white, 8% on dark).

---

### Task 1: Prepare Landmark Assets (7 copied + 6 generated)
- Copy `canada.jpg`, `uk.jpg`, `australia.jpg`, `usa.jpg`, `germany.jpg`, `ireland.jpg`, `new-zealand.jpg` from `public/images/landmarks/` to `partner-kit/assets/landmarks/`.
- Generate 6 daylight editorial landmark photos (no text/watermarks, vertical/square-friendly framing) into `partner-kit/assets/landmarks/`:
  `france.jpg`, `spain.jpg`, `dubai.jpg`, `singapore.jpg`, `malaysia.jpg`, `switzerland.jpg`.
- Visually inspect all 6 generated photos with `read_file`.

### Task 2: Create Modular Country Data & HTML Builder
- Create `scripts/brochure-data.mjs` containing:
  - TESCA company stats, services (12), and office contacts (`+91 98241 52731`, `+91 99250 60609`, both Surat addresses).
  - All 13 countries in exact order: Canada, United Kingdom, Australia, United States, Germany, France, Spain, Ireland, New Zealand, Dubai / UAE, Singapore, Malaysia, Switzerland.
  - Inline SVG icon map and crisp inline SVG flags for all 13 countries.
  - Real UK/Spain/France/Germany lists from repo & `country brochure.pdf`, plus widely-recruited international-student colleges for the other 9 countries.
- Create `scripts/build-study-abroad-brochure.mjs` that generates `partner-kit/study-abroad-brochure.html` (exact 32 `<section class="page">` blocks) and exports `partner-kit/TESCA-Study-Abroad-Brochure.pdf` via headless Chrome / Edge.

### Task 3: Render & Visually Verify PDF
- Run `node scripts/build-study-abroad-brochure.mjs`.
- Verify exact page count = `32` and check file size.
- Spot-check rendered PDF pages visually via `read_file` (Cover, About, Services, Comparison Table, representative Country Process + Quick Facts pages across all regions, Checklist, Back Cover) for zero clipping, overflow, overlap, or contrast issues.
- Fix any layout issue found and re-export.
- Confirm `git status` shows only new brochure files/specs/assets (no edits to existing reference PDFs or website pages).
