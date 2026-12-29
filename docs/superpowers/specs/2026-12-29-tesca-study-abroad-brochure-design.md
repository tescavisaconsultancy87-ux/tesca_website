# Design Specification: TESCA Study Abroad & Country Process Brochure (PDF)

**Date:** 2026-12-29  
**Output Files:**
- Source HTML: `partner-kit/study-abroad-brochure.html`
- Generated PDF: `partner-kit/TESCA-Study-Abroad-Brochure.pdf`
- Local brochure assets: `partner-kit/assets/landmarks/` (copy/generate per country) and inline SVG flags/icons
- Build script: `scripts/export-brochure-pdf.mjs` (or headless Chrome command using installed `chrome.exe` / `msedge.exe`)

*(Note: Keep existing `partner-kit/country brochure.pdf`, `partner-kit/brochure.html`, and `partner-kit/TESCA-Partnership-Brochure.pdf` untouched for reference.)*

---

## 1. Intent & Why

TESCA currently has two separate reference PDFs in `partner-kit/`:
1. `TESCA-Partnership-Brochure.pdf` (HTML→PDF, 6 pages) — strong TESCA branding (navy, teal, orange, watermark, typography, Surat offices, crisp selectable text), built for B2B partners.
2. `country brochure.pdf` (15 MB, 8 pages) — good visual layout concept (landmark photos, country accents, "Why [Country]?", step-by-step visa process, quick stats), **but** covers only 3 of the 9 cover countries (Spain, France, Germany), mixes 3 different templates, omits TESCA's full expertise, uses inconsistent wording/typos, and is heavy flattened images.

**Goal:** Build **one single, clean, HTML-to-PDF brochure** that introduces **TESCA as a company & our expertise first**, then walks through **every country's study & visa process** in a consistent, visual, easy-to-read format.

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **One unified PDF** covering Company & Expertise → Country Overview → Individual Country Guides (2 airy pages per country) → Back Cover.
- **Simplest English words & short sentences** (easy for Indian students and parents to read on WhatsApp or in the Surat office; no dense immigration jargon—explain acronyms like `CAS`, `I-20`, `APS`, `GIC`, `CoE` in 3–5 simple words).
- **Low density per page** — generous white space, large readable typography, icons, landmark photos, scannable cards/pills.
- **Consistent brand system** inspired by `TESCA-Partnership-Brochure.pdf` (`#0B253A` navy, `#006B6B` teal, `#F08A00` orange, `Playfair Display` + `Plus Jakarta Sans` + `Inter`), paired with a **subtle per-country accent color strip** (inspired by `country brochure.pdf`) so each country feels distinct while clearly belonging to one brand.
- **Rich images & stats** — real/high-quality landmark photo for every single country, country flag, clear process flow diagram (`01 → 02 → ...`), and key cost/intake/work stats.
- **Crisp selectable vector text** and reasonable file size (target under ~10–12 MB; avoid bloated 15 MB flattened PDFs).

### Non-Goals
- Do **not** build separate per-country PDFs right now (user explicitly asked for **one PDF**).
- Do **not** include B2B franchise/sub-agent commission terms (`₹50K deposit`, `60/40 split`) — this is the **company + student study-abroad brochure**, not the partner contract brochure.
- Do **not** modify `TESCA-Partnership-Brochure.pdf`, `brochure.html`, `country brochure.pdf`, or any website Astro pages.

### Anti-Goals (Failure even if it technically renders)
- Walls of paragraph text or crammed 2-column fine print.
- Inconsistent fonts/templates across different countries (like the old `country brochure.pdf`).
- Broken images, missing fonts, clipped bottom footers, or overflowing page heights when printed via headless Chrome.
- Reusing a wrong landmark photo for a country (e.g., generic London/Paris image for Spain or Switzerland).

## 3. Approaches Considered

| Approach | Description | Trade-offs | Status |
|---|---|---|---|
| **1. One Unified HTML→PDF, 2 Airy Pages per Country** | Cover + Company & Expertise + Comparison Table + 2 clean pages per country (Process + Facts) + Back Cover. Rendered via headless Chrome to A4 PDF. | Longer page count (~31 pages), **but** keeps every page super clean, visual, simple, and matches both references. | **Picked (recommended)** |
| **2. Compact 1 Page per Country (~17 pages)** | Squeezes photo + shortened process + fees/universities onto one A4 page. | Faster scroll, **but** cramped layout — directly conflicts with *"not too many information in page"*. | Dropped |
| **3. Separate PDF per Country + Master PDF** | Exports 13 individual 2-page PDFs plus a master book. | Helpful later, **but** user explicitly asked for *"one pdf covering our company and then country brochure"*. | Dropped |

## 4. Document Structure (32 Pages, A4 Portrait `210mm × 297mm` — Multiple of 4)

### Part 1 — Our Company & Expertise (Pages 1–4)
1. **Page 1: Cover**
   - Full-bleed hero image (`cover-campus.jpg` or clean student/globe composite), navy gradient overlay, top orange/teal stripe, TESCA logo pill, badge *"STUDY ABROAD & VISA GUIDE • 2026"*.
   - Headline: *"Your Dream. Our Guidance."*
   - 1-line subtitle: *"Simple step-by-step guide to study in top countries — with TESCA since 2005."*
   - Row of **13 crisp country flags** (Australia, Canada, USA, UK, Germany, France, Spain, Ireland, New Zealand, Dubai/UAE, Singapore, Malaysia, Switzerland).
   - 4 KPI glass tiles: `21+ Years` · `30,000+ Students` · `97% Visa Success` · `4.9★ Reviews`.
   - Footer bar: `tescavisa.com` · `+91 98241 52731 | +91 99250 60609`.
2. **Page 2: About TESCA & Our Track Record**
   - Short warm intro (Surat-based since 2005, Simada Naka & Mota Varachha).
   - Mission, Vision, Our Promise (3 crisp icon cards — 1–2 short sentences each).
   - Visual stats row (reusing clean inline SVG charts from `brochure.html`): **97% Visa Success Ring** + **Growth Bar Chart (2005 → 2026: 30,000+ Students)**.
   - Friendly photo from existing `partner-kit/assets/counselling-office.jpg`.
3. **Page 3: Our Services & Expertise**
   - Headline: *"Everything You Need — Under One Roof"*.
   - Clean 3×4 icon grid of **TESCA's 12 services** in plain 4–6 word descriptions:
     1. Free Counselling
     2. Course & College Match
     3. University Applications
     4. SOP & LOR Writing Help
     5. Scholarships & Fee Waivers
     6. IELTS, PTE & Spoken English
     7. Student Visa Filing
     8. Mock Visa Interviews
     9. Education Loans & Funds
     10. Visitor, Dependent & PR Help
     11. Visa Refusal Re-Apply Help
     12. Housing, Forex & Flight Tickets
   - Bottom highlight strip showing simple 4-step journey with TESCA: *Free Chat → Admission → Visa File → Fly Abroad* + classroom photo (`language-training.jpg`).
4. **Page 4: All 13 Countries at a Glance**
   - Clean, spacious comparison table (alternating tinted rows, inline tiny flags, bold short values) covering all 13 countries:
     - **Country** · **Main Intake** · **Approx. Tuition / Yr** · **Part-Time Work** · **Work After Study**
   - Simple 1-line legend below: *"Amounts are approximate averages per year. Ask our team for exact course fees."*

### Part 2 — Country Brochure (Pages 5–30, 2 Pages × 13 Countries)

**Country order (most popular for Indian/Surat students first, then Europe & Asia):**
1. **Canada** (Pages 5–6) — Accent `#C8102E` (Maple Red)
2. **United Kingdom** (Pages 7–8) — Accent `#1D4ED8` (Royal Blue)
3. **Australia** (Pages 9–10) — Accent `#0F766E` / `#1D428A` (Deep Aussie Blue/Gold)
4. **United States** (Pages 11–12) — Accent `#1E3A8A` (Navy / Crimson)
5. **Germany** (Pages 13–14) — Accent `#B45309` (Black / Gold / Red)
6. **France** (Pages 15–16) — Accent `#1D4ED8` (Tricolor Blue / Red)
7. **Spain** (Pages 17–18) — Accent `#991B1B` (Crimson / Gold)
8. **Ireland** (Pages 19–20) — Accent `#047857` (Emerald Green)
9. **New Zealand** (Pages 21–22) — Accent `#0E7490` (Ocean Teal)
10. **Dubai / UAE** (Pages 23–24) — Accent `#B45309` (Desert Gold / Green)
11. **Singapore** (Pages 25–26) — Accent `#BE123C` (Ruby Red)
12. **Malaysia** (Pages 27–28) — Accent `#1E40AF` (Cobalt / Gold)
13. **Switzerland** (Pages 29–30) — Accent `#DC2626` (Swiss Red)

**Every Country uses the exact same clean 2-page template** (matching `country brochure.pdf`'s strengths without inconsistent layouts):

- **Page A — Story & Visa Process**
  - Standard TESCA interior header (logo + pill tag `STUDY ABROAD • 01 / 13` with country accent tint).
  - Top hero split: Left = Flag + *"STUDY IN"* + big serif **Country Name** + 1-line simple tagline + **5 short "Why Choose?" bullets** (with crisp inline SVG icons). Right = tall rounded **landmark photo**.
  - Main area: **Step-by-Step Visa Process** — **8 to 10 numbered steps** (`01` → `08/10`) in a clean 2-column vertical flow with soft connecting line, circle number badges tinted in country accent, simple SVG icon, bold **short step title** (2–5 words), and 1 short plain-English subline (5–8 words max).
  - Standard TESCA footer (`tescavisa.com • +91 98241 52731 | +91 99250 60609` + page number `05 / 31`).

- **Page B — Quick Facts, Costs & Top Colleges**
  - Standard TESCA interior header (`STUDY IN [COUNTRY] • QUICK FACTS`).
  - Compact horizontal banner strip with country accent & 3 hero stats (e.g., *Main Intake*, *Post-Study Work*, *Part-Time Work*).
  - **2×2 / 2×3 Visual Info Cards** (large icons, short bullets, generous padding):
    - **Intakes & When to Apply** (simple months, e.g., *Sep (Main)*, *Jan*)
    - **Courses & Duration** (Bachelor / Master / Diploma years)
    - **Tuition Fees / Year** (approx. local currency)
    - **Living Cost / Year** (approx. local currency + required proof e.g. GIC / Blocked Account explained simply)
    - **Simple Entry Rules** (12th %, Bachelor %, IELTS/PTE/MOI, gap note in plain words)
    - **Work & Stay Options** (part-time hours + post-study work / PR path hint)
  - **Top Universities / Colleges** — 6 to 9 well-known institutions in a neat 3-column pill/card grid (consistent icons, zero clutter).
  - Bottom 1-line **"TESCA Tip"** callout strip in soft tinted background (e.g., *"Free public colleges in Germany — only a small semester fee."*).

### Part 3 — Student Checklist & Back Cover (Pages 31–32)
- **Page 31: Simple Document Checklist & Next Steps**
  - Visual, tick-box checklist grouped into 4 tiny cards (Academic Papers, English Test & ID, Money Papers, Application Papers like SOP/LOR/CV) + *"Bring these to your free first chat."*
  - Keeps the PDF at **32 pages** (multiple of 4) so it works cleanly both on WhatsApp/screen **and** if ever printed double-sided as a booklet.
- **Page 32: Back Cover — Start Your Free Consultation**
- Subtle white watermark logo (`opacity: 0.08` on dark cover; `opacity: 0.05` on light interior pages so content stays crisp and ultra-readable).
- Badge: *"FREE FIRST COUNSELLING"*
- Headline: *"Ready to Study Abroad?"*
- Subtext: *"Call, WhatsApp, or visit our Surat offices. Our team will check your profile and guide you step by step."*
- 3 CTA boxes: **Call / WhatsApp** (`+91 98241 52731` / `+91 99250 60609`), **Email** (`tescavisaconsultancy87@gmail.com`), **Website** (`tescavisa.com`).
- **Two Office Address Cards**:
  - Main Office — Simada Naka (`110, 111, 112, Royal Arcade, Simada Naka, Surat, Gujarat — 395013`)
  - Branch Office — Mota Varachha (`106–107, Ambika Pinnacle, Lajamni Chowk, Mota Varachha, Surat, Gujarat — 394101`)
- Social bar (`Instagram @tesca_visaconsultancy` · `Facebook /tescavisaconsultancy` · `YouTube @tescavisaconsultancy`).
- Footer note: *"© 2026 TESCA Visa Consultancy. Fees, rules & visa steps may change. Confirm latest updates with our counsellor."*

## 5. Assets & Technical Details

### Visual & Layout Design
- **Page size:** A4 portrait (`210mm × 297mm`), `@page { size: A4 portrait; margin: 0; }`, `print-color-adjust: exact`.
- **Fonts:** Google Fonts loaded cleanly (with system fallbacks) — `Playfair Display` (headlines), `Plus Jakarta Sans` (labels, stats, badges), `Inter` (body text).
- **Watermark:** Tilted TESCA logo (`partner-kit/assets/tesca-logo-transparent.png`) lowered from 13% → **5%** opacity on white interior pages (8% white on cover/back) so text & photos remain sharp and effortless to read.
- **Icons:** Crisp inline SVGs (Lucide-style thin strokes) — zero emoji rendering glitches in headless Chrome PDF.
- **Flags:** Crisp inline SVGs or local high-res PNGs saved under `partner-kit/assets/flags/` so rendering works reliably offline.

### Landmark Photography Plan
Copy existing 7 country photos from `public/images/landmarks/` into `partner-kit/assets/landmarks/` (and optimize/resize if oversized so total PDF stays crisp and under ~10–12 MB):
- Ready in repo: `canada.jpg`, `uk.jpg`, `australia.jpg`, `usa.jpg`, `germany.jpg`, `ireland.jpg`, `new-zealand.jpg`
- **Generate with `image-generator` subagent** (matching editorial daylight photography style, no text/watermarks; note: visually inspect architectural accuracy of landmarks before embedding, and replace with real photos if any landmark looks distorted or if the user supplies replacements): `france.jpg` (Eiffel Tower), `spain.jpg` (Seville Plaza de España / Barcelona landmark), `dubai.jpg` (Dubai skyline), `singapore.jpg` (Marina Bay Sands skyline), `malaysia.jpg` (Petronas Towers), `switzerland.jpg` (Swiss Alps & Lucerne lake).

### PDF Export Pipeline
- Use installed Google Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) via `--headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf=... --virtual-time-budget=10000` (with fallback to `msedge.exe`).
- Wait for fonts & local images to load cleanly before printing.
- Verify rendered PDF visually by inspecting generated page counts, file size, and converting sample pages (Cover, Company pages, Comparison Table, 3–4 Country spreads, Back Cover) to PNG / viewing via `read_file` to catch any overflow, clipping, alignment, or contrast issues.

## 6. Builder's Calls & Data Verification Note

- **13 countries included** (all 9 cover flags from `country brochure.pdf` + 4 additional destinations from `tescavisa.com`: Dubai/UAE, Singapore, Malaysia, Switzerland). User can trim any country during review.
- **Both phone numbers shown** (`+91 98241 52731` and `+91 99250 60609`) so it matches `country brochure.pdf` and `TESCA-Partnership-Brochure.pdf`.
- **Watermark kept subtle (5%)** instead of 13% so pages look cleaner and easier to read.
- **Universities list call (approved):** Use real partner-heavy lists already in repo for **UK** (`db/seed.sql`) and **Spain, France, Germany** (`partner-kit/country brochure.pdf`), and well-known international-student universities/colleges matching realistic entry rules for the remaining 9 countries. Keep all country content in a single structured JS/data array inside the generator script so any university or fee can be swapped in seconds.
- **Data accuracy**: Because `country brochure.pdf` and `src/pages/study-abroad/[country].astro` contain a few differing figures (e.g., Germany blocked account `€11,208` vs `€11,904`, Canada GIC/living costs, Australia living proof, UK fees, France/Spain requirements), the builder should **reconcile and label figures as approximate**, use current well-known published numbers (without inventing exact deadlines that change yearly), and present a short fact-check summary table alongside the finished PDF so TESCA can confirm every fee/rule before sharing publicly.
- **Plain-English copy rules**:
  - Max 12–14 words per sentence.
  - Explain acronyms once in brackets: e.g., *CAS (college visa letter)*, *I-20 (US study letter)*, *APS (India document check)*, *GIC (bank living fund)*, *CoE (seat confirm letter)*, *MOI (English-medium school proof)*.
  - No *"hereinafter"*, *"mandatory regulatory dossier"*, *"compliance thresholds"*, or *"LIVING EXPS."*.

## 7. Verification Criteria
1. Single PDF saved at `partner-kit/TESCA-Study-Abroad-Brochure.pdf`, exact page count **32 pages** (A4 portrait, multiple of 4, zero blank pages or accidental overflow pages).
2. Every single country (all 13) has its own unique, crisp landmark photo, flag, simple process flow (8–10 steps), quick facts, and 6–9 universities.
3. File size reasonably optimized (target ~6–12 MB, ideally smaller than the 15 MB old PDF) with crisp selectable vector text.
4. Visual inspection of Cover, About, Services, Comparison Table, Spain, France, Germany, Canada, UK, USA, Australia, Dubai, Switzerland, and Back Cover confirms zero clipping, zero text overlap, balanced white space, and consistent typography.
5. `git diff` / repo check confirms original reference PDFs and website files were untouched.
