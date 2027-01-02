import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { COMPANY, ICONS, FLAGS, COUNTRIES } from "./brochure-data.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const HTML_PATH = path.join(ROOT, "partner-kit", "study-abroad-brochure.html");
const PDF_PATH = path.join(ROOT, "partner-kit", "TESCA-Study-Abroad-Brochure.pdf");
const TOTAL_PAGES = 4 + COUNTRIES.length * 2 + 2; // 4 intro + 26 country + checklist + back cover = 32

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const pad2 = (n) => String(n).padStart(2, "0");

function headerChrome(tagText, accentColor = "#006B6B", accentSoft = "#EAF6F6") {
  return `
    <div class="p-head">
      <img src="assets/tesca-logo.png" alt="TESCA Visa Consultancy" />
      <span class="p-tag" style="color:${accentColor};background:${accentSoft};border:0.75pt solid ${accentColor}26;">${esc(tagText)}</span>
    </div>`;
}

function footerChrome(pageNum, label = "Study Abroad &amp; Visa Guide") {
  return `
    <div class="p-foot">
      <span><strong>${esc(COMPANY.name)}</strong> &nbsp;•&nbsp; ${label} &nbsp;•&nbsp; ${esc(COMPANY.website)} &nbsp;•&nbsp; ${esc(COMPANY.phonePrimary)}</span>
      <span class="pg">${pad2(pageNum)} / ${pad2(TOTAL_PAGES)}</span>
    </div>`;
}

function watermark(dark = false) {
  return `<img src="assets/tesca-logo-transparent.png" alt="" class="watermark-logo${dark ? " wm-dark" : ""}" aria-hidden="true" />`;
}

function buildCover() {
  const flagsHtml = COUNTRIES.map(
    (c) => `
      <div class="rc-flag">
        <div class="rc-flag-svg">${FLAGS[c.flag]}</div>
        <span>${esc(c.name.replace("United Kingdom", "UK").replace("United States", "USA").replace("New Zealand", "NZ").replace("Dubai / UAE", "Dubai"))}</span>
      </div>`
  ).join("");

  const kpisHtml = COMPANY.kpis
    .map(
      (k) => `
      <div class="rc-kpi">
        <b>${esc(k.value)}</b>
        <span>${esc(k.label)}</span>
      </div>`
    )
    .join("");

  return `
  <!-- PAGE 1: COVER (Royal Emerald-Obsidian & Champagne Gold) -->
  <section class="page royal-cover">
    <div class="rc-frame-outer" aria-hidden="true"></div>
    <div class="rc-frame-inner" aria-hidden="true">
      <span class="rc-corner tl"></span>
      <span class="rc-corner tr"></span>
      <span class="rc-corner bl"></span>
      <span class="rc-corner br"></span>
    </div>
    ${watermark(true)}
    <div class="rc-inner">
      <div class="rc-head">
        <div class="rc-logo-crest">
          <img src="assets/tesca-logo.png" alt="TESCA Visa Consultancy" />
        </div>
        <div class="rc-edition-wrap">
          <span class="rc-edition-top">SINCE ${esc(COMPANY.since)} &nbsp;<em class="rc-red-dot">◆</em>&nbsp; EDITION ${esc(COMPANY.year)}</span>
          <span class="rc-edition-sub">Official Student Prospectus</span>
        </div>
      </div>

      <div class="rc-title-block">
        <div class="rc-kicker">${COUNTRIES.length} Global Destinations &nbsp;·&nbsp; Two Decades of Trust</div>
        <h1 class="rc-h1">Study Abroad<br /><span>Country Guide</span></h1>
        <div class="rc-ornament" aria-hidden="true">
          <i class="t"></i><span>◆</span><i class="o"></i>
        </div>
        <p class="rc-lead">
          Visas, fees, intakes &amp; leading universities — distilled into one clear guide.
        </p>
      </div>

      <div class="rc-photo-mat">
        <div class="rc-photo-wrap">
          <img src="assets/cover-indian-campus.jpg" alt="Indian students walking on a university campus" />
          <div class="rc-photo-vignette"></div>
        </div>
      </div>

      <div class="rc-kpi-strip">${kpisHtml}</div>

      <div class="rc-flags-block">
        <div class="rc-flags-label"><span></span>Curated Destinations<span></span></div>
        <div class="rc-flags-grid">${flagsHtml}</div>
      </div>
    </div>

    <div class="rc-foot">
      <span><strong>${esc(COMPANY.website)}</strong> &nbsp;·&nbsp; Simada Naka &amp; Mota Varachha, Surat</span>
      <span class="rc-foot-ph">${esc(COMPANY.phonePrimary)} &nbsp;|&nbsp; ${esc(COMPANY.phoneSecondary)}</span>
    </div>
  </section>`;
}

function buildAbout() {
  return `
  <!-- PAGE 2: ABOUT TESCA (Compact Brand-Matched Heritage Charter) -->
  <section class="page">
    ${watermark(false)}
    ${headerChrome("01 • About TESCA", "#006B6B", "#EAF6F6")}
    <div class="p-body about-tight">
      <div class="kicker">Since ${esc(COMPANY.since)} &nbsp;·&nbsp; Surat, Gujarat</div>
      <h2 class="h2">About TESCA Visa Consultancy</h2>
      <div class="bar"></div>

      <div class="split-about-royal">
        <div>
          <p class="lead-p tight-lead">
            For <strong>21+ years</strong>, TESCA has guided Gujarat’s families from first question to campus arrival — with calm, honest, file-by-file precision.
          </p>
          <div class="charter-2x2">
            <div class="ch-card c-teal">
              <div class="ch-head"><span class="ch-ic teal">${ICONS.eye}</span><h4>Vision</h4></div>
              <p>To be India’s most trusted global education house.</p>
            </div>
            <div class="ch-card c-orange">
              <div class="ch-head"><span class="ch-ic orange">${ICONS.target}</span><h4>Mission</h4></div>
              <p>Honest counsel, spotless files, confident departures.</p>
            </div>
            <div class="ch-card c-navy">
              <div class="ch-head"><span class="ch-ic navy">${ICONS.shield}</span><h4>Core Values</h4></div>
              <p>Integrity · Clarity · Care · Excellence.</p>
            </div>
            <div class="ch-card c-red">
              <div class="ch-head"><span class="ch-ic red">${ICONS.trophy}</span><h4>Goals</h4></div>
              <p>100% transparent guidance for every family.</p>
            </div>
          </div>
        </div>
        <div class="photo about-photo-royal">
          <img src="assets/about-counselling-new.jpg" alt="TESCA counselling session" />
        </div>
      </div>

      <div class="charts-row royal-charts">
        <div class="chart-card royal-card">
          <div class="chart-title">Visa Success Rate</div>
          <div style="display:flex;align-items:center;justify-content:center;flex:1;">
            <svg width="160" height="160" viewBox="0 0 180 180">
              <circle cx="90" cy="90" r="68" fill="none" stroke="#E2E8F0" stroke-width="17"/>
              <circle cx="90" cy="90" r="68" fill="none" stroke="#006B6B" stroke-width="17"
                stroke-linecap="round" stroke-dasharray="414 427" transform="rotate(-90 90 90)"/>
              <circle cx="90" cy="90" r="56" fill="none" stroke="#F08A00" stroke-width="1.3" stroke-dasharray="3 4"/>
              <text x="90" y="88" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="36" font-weight="800" fill="#0B253A">97%</text>
              <text x="90" y="109" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="700" fill="#006B6B" letter-spacing="1.2">APPROVAL RATE</text>
            </svg>
          </div>
          <p class="chart-note">Disciplined documentation backing every student file.</p>
        </div>

        <div class="chart-card royal-card">
          <div class="chart-title">Two Decades of Measured Growth</div>
          <svg viewBox="0 0 360 150" width="100%" style="margin:auto 0;">
            <line x1="28" y1="122" x2="340" y2="122" stroke="#CBD5E1" stroke-width="1.2"/>
            <line x1="28" y1="88" x2="340" y2="88" stroke="#E2E8F0" stroke-width="0.9" stroke-dasharray="3 3"/>
            <line x1="28" y1="54" x2="340" y2="54" stroke="#E2E8F0" stroke-width="0.9" stroke-dasharray="3 3"/>
            <rect x="46" y="100" width="46" height="22" rx="5" fill="#94A3B8"/>
            <rect x="122" y="78" width="46" height="44" rx="5" fill="#0F9D9A"/>
            <rect x="198" y="50" width="46" height="72" rx="5" fill="#006B6B"/>
            <rect x="274" y="22" width="46" height="100" rx="5" fill="#F08A00"/>
            <text x="69" y="94" text-anchor="middle" font-size="9.5" font-weight="700" fill="#475569">Founded</text>
            <text x="145" y="72" text-anchor="middle" font-size="9.5" font-weight="700" fill="#006B6B">Growing</text>
            <text x="221" y="44" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0B253A">Trusted</text>
            <text x="297" y="15" text-anchor="middle" font-size="11" font-weight="800" fill="#CC6E00">30,000+</text>
            <text x="69" y="139" text-anchor="middle" font-size="10" font-weight="700" fill="#0B253A">2005</text>
            <text x="145" y="139" text-anchor="middle" font-size="10" font-weight="700" fill="#0B253A">2012</text>
            <text x="221" y="139" text-anchor="middle" font-size="10" font-weight="700" fill="#0B253A">2019</text>
            <text x="297" y="139" text-anchor="middle" font-size="10" font-weight="700" fill="#0B253A">2026</text>
          </svg>
          <p class="chart-note">Two Surat offices backing every admission &amp; visa application.</p>
        </div>
      </div>

      <div class="quote-strip royal-quote">
        <span class="q-mark">&ldquo;</span>
        <span><strong>Your ambition. Our discipline. A world-class future.</strong> &nbsp;—&nbsp; TESCA Since 2005</span>
      </div>
    </div>
    ${footerChrome(2)}
  </section>`;
}

function buildServices() {
  const palette = ["teal", "orange", "navy"];
  const cards = COMPANY.services
    .map(
      (s, i) => `
      <div class="srv-card ${palette[i % 3]}">
        <div class="srv-icon">${ICONS[s.icon]}</div>
        <h4>${esc(s.title)}</h4>
        <p>${esc(s.desc)}</p>
      </div>`
    )
    .join("");

  return `
  <!-- PAGE 3: OUR SERVICES & EXPERTISE -->
  <section class="page">
    ${watermark(false)}
    ${headerChrome("02 • Our Expertise")}
    <div class="p-body">
      <div class="kicker">Complete Support</div>
      <h2 class="h2">Everything You Need — Under One Roof</h2>
      <div class="bar"></div>
      <p class="sub">From your first free chat to landing in your new country, our team handles every step with you.</p>

      <div class="srv-grid">${cards}</div>

      <div class="journey-box">
        <div class="journey-title">How Your Journey Works With TESCA</div>
        <div class="journey-steps">
          <div class="j-step"><span class="j-num">1</span><b>Free Chat</b><small>Pick country &amp; course</small></div>
          <div class="j-arrow">→</div>
          <div class="j-step"><span class="j-num o">2</span><b>Admission</b><small>SOP, form &amp; offer letter</small></div>
          <div class="j-arrow">→</div>
          <div class="j-step"><span class="j-num">3</span><b>Visa File</b><small>Funds, check &amp; interview</small></div>
          <div class="j-arrow">→</div>
          <div class="j-step"><span class="j-num o">4</span><b>Fly Abroad</b><small>Room, forex &amp; tickets</small></div>
        </div>
      </div>

      <div class="srv-banner">
        <div class="photo srv-photo">
          <img src="assets/services-class-new.jpg" alt="TESCA IELTS and English classes" />
        </div>
        <div class="srv-banner-text">
          <span class="mini-pill">Also Inside TESCA</span>
          <h3>IELTS • PTE • TOEFL • Spoken English</h3>
          <p>Friendly trainers in Surat help you build strong speaking confidence, score higher in exams, and pass visa interviews easily.</p>
          <div class="srv-pills">
            <span>Mock Tests</span>
            <span>Daily Speaking</span>
            <span>Small Batches</span>
            <span>Flexible Timing</span>
          </div>
        </div>
      </div>
    </div>
    ${footerChrome(3)}
  </section>`;
}

function buildComparisonTable() {
  const rows = COUNTRIES.map(
    (c, i) => `
      <tr class="${i % 2 === 1 ? "alt" : ""}">
        <td class="td-country">
          <span class="tbl-flag">${FLAGS[c.flag]}</span>
          <strong>${esc(c.name)}</strong>
        </td>
        <td>${esc(c.summaryIntake)}</td>
        <td class="td-bold" style="color:${c.accentDark};">${esc(c.summaryTuition)}</td>
        <td>${esc(c.summaryPartTime)}</td>
        <td><span class="tbl-pill" style="background:${c.accentSoft};color:${c.accentDark};">${esc(c.summaryPostStudy)}</span></td>
      </tr>`
  ).join("");

  return `
  <!-- PAGE 4: ALL 13 COUNTRIES AT A GLANCE -->
  <section class="page">
    ${watermark(false)}
    ${headerChrome("03 • Quick Compare")}
    <div class="p-body">
      <div class="kicker">Compare in 10 Seconds</div>
      <h2 class="h2">All ${COUNTRIES.length} Countries at a Glance</h2>
      <div class="bar"></div>
      <p class="sub">Pick the country that fits your budget, intake month, and career plan. Turn the page for each country’s full process.</p>

      <div class="tbl-wrap">
        <table class="cmp-table">
          <thead>
            <tr>
              <th>Country</th>
              <th>Main Intakes</th>
              <th>Approx. Fee / Year</th>
              <th>Part-Time Work</th>
              <th>After Study</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>

      <div class="compare-note">
        <div class="note-icon">${ICONS.lightbulb}</div>
        <p><strong>*Note:</strong> Tuition fees, work hours, and visa rules change from time to time. Always confirm the latest figures with a TESCA counsellor before applying.</p>
      </div>
    </div>
    ${footerChrome(4)}
  </section>`;
}

function buildCountryPageA(c, idx, pageNum) {
  const half = Math.ceil(c.steps.length / 2);
  const leftSteps = c.steps.slice(0, half);
  const rightSteps = c.steps.slice(half);
  const needsSpacer = rightSteps.length < leftSteps.length;

  const renderCol = (list, startIdx, isRight = false) =>
    list
      .map(
        (s, j) => `
        <div class="step-item">
          <div class="step-num" style="background:${c.accent};">${pad2(startIdx + j + 1)}</div>
          <div class="step-ic" style="color:${c.accent};background:${c.accentSoft};">${ICONS[s.icon]}</div>
          <div class="step-txt">
            <b>${esc(s.title)}</b>
            <span>${esc(s.note)}</span>
          </div>
        </div>`
      )
      .join("") +
    (isRight && needsSpacer
      ? `<div class="step-item step-end" style="background:${c.accentSoft}88;border-color:${c.accent}55;">
          <div class="step-num" style="background:${c.accentDark};">${ICONS.sparkle.replace("<svg ", '<svg style="width:4.4mm;height:4.4mm;" ')}</div>
          <div class="step-ic" style="color:${c.accentDark};background:#fff;">${ICONS.chat}</div>
          <div class="step-txt">
            <b style="color:${c.accentDark};">TESCA Supports Every Step</b>
            <span>From college shortlisting to your flight ticket.</span>
          </div>
        </div>`
      : "");

  const whyHtml = c.why
    .map(
      (w) => `
      <div class="why-item">
        <span class="why-ic" style="color:${c.accent};background:${c.accentSoft};">${ICONS[w.icon]}</span>
        <span>${esc(w.text)}</span>
      </div>`
    )
    .join("");

  const imgPos = c.flag === "ae" ? "object-position:75% center;" : "object-position:center center;";

  return `
  <!-- PAGE ${pageNum}: ${c.name.toUpperCase()} — STORY & PROCESS -->
  <section class="page country-page">
    <div class="c-top-accent" style="background:linear-gradient(90deg, ${c.accent} 0%, ${c.accentDark} 65%, #F08A00 100%);"></div>
    ${watermark(false)}
    ${headerChrome(`Country ${pad2(idx + 1)} / ${COUNTRIES.length} • Process`, c.accentDark, c.accentSoft)}
    <div class="p-body c-body">
      <div class="c-hero">
        <div class="c-hero-left">
          <div class="c-flag-row">
            <span class="c-flag-big">${FLAGS[c.flag]}</span>
            <span class="c-kicker" style="color:${c.accent};">Study In</span>
          </div>
          <h2 class="c-title" style="color:${c.accentDark};">${esc(c.name)}</h2>
          <div class="c-bar" style="background:linear-gradient(90deg, ${c.accent}, #F08A00);"></div>
          <p class="c-tag">${esc(c.tagline)}</p>

          <div class="why-box" style="border-color:${c.accent}2B;background:${c.accentSoft}66;">
            <div class="why-title" style="color:${c.accentDark};">Why Choose ${esc(c.name)}?</div>
            ${whyHtml}
          </div>
        </div>

        <div class="c-hero-right">
          <div class="c-photo-frame" style="border-color:${c.accent}33;">
            <img src="${esc(c.photo)}" alt="${esc(c.name)} landmark" style="${imgPos}" />
            <div class="c-photo-badge" style="background:${c.accentDark}E6;">
              <span class="mini-fl">${FLAGS[c.flag]}</span>
              ${esc(c.name)}
            </div>
          </div>
        </div>
      </div>

      <div class="proc-section">
        <div class="proc-head">
          <span class="proc-ic" style="background:${c.accent};">${ICONS.checkCircle}</span>
          <h3>Simple Step-by-Step Visa Process</h3>
          <span class="proc-count" style="color:${c.accentDark};background:${c.accentSoft};">${c.steps.length} Easy Steps</span>
        </div>

        <div class="proc-grid">
          <div class="proc-col">
            <div class="proc-line" style="background:${c.accent}33;"></div>
            ${renderCol(leftSteps, 0, false)}
          </div>
          <div class="proc-col">
            <div class="proc-line" style="background:${c.accent}33;"></div>
            ${renderCol(rightSteps, half, true)}
          </div>
        </div>
      </div>
    </div>
    ${footerChrome(pageNum, `Study in ${esc(c.name)}`)}
  </section>`;
}

function buildCountryPageB(c, idx, pageNum) {
  const heroStats = c.heroStats
    .map(
      (s) => `
      <div class="cs-stat">
        <small>${esc(s.label)}</small>
        <b>${esc(s.value)}</b>
      </div>`
    )
    .join("");

  const renderBullets = (arr) => arr.map((item) => `<li><span class="li-dot" style="background:${c.accent};"></span>${esc(item)}</li>`).join("");

  const uniGrid = c.universities
    .map(
      (u) => `
      <div class="uni-item">
        <span class="uni-dot" style="background:${c.accentSoft};color:${c.accentDark};">${ICONS.building}</span>
        <span>${esc(u)}</span>
      </div>`
    )
    .join("");

  return `
  <!-- PAGE ${pageNum}: ${c.name.toUpperCase()} — QUICK FACTS -->
  <section class="page country-page">
    <div class="c-top-accent" style="background:linear-gradient(90deg, ${c.accent} 0%, ${c.accentDark} 65%, #F08A00 100%);"></div>
    ${watermark(false)}
    ${headerChrome(`Country ${pad2(idx + 1)} / ${COUNTRIES.length} • Quick Facts`, c.accentDark, c.accentSoft)}
    <div class="p-body c-body">
      <div class="cf-head">
        <span class="c-flag-big">${FLAGS[c.flag]}</span>
        <div>
          <div class="c-kicker" style="color:${c.accent};margin-bottom:0.5mm;">Quick Facts &amp; Costs</div>
          <h2 class="cf-title" style="color:${c.accentDark};">Study in ${esc(c.name)}</h2>
        </div>
      </div>

      <div class="cs-banner" style="background:linear-gradient(135deg, ${c.accentDark}, ${c.accent});">
        ${heroStats}
      </div>

      <div class="facts-grid">
        <div class="f-card">
          <div class="f-head"><span class="f-ic" style="background:${c.accentSoft};color:${c.accent};">${ICONS.calendar}</span><h4>Intakes</h4></div>
          <ul>${renderBullets(c.intakes)}</ul>
        </div>
        <div class="f-card">
          <div class="f-head"><span class="f-ic" style="background:${c.accentSoft};color:${c.accent};">${ICONS.graduation}</span><h4>Courses &amp; Duration</h4></div>
          <ul>${renderBullets(c.courses)}</ul>
        </div>
        <div class="f-card highlight" style="border-color:${c.accent}40;background:${c.accentSoft}55;">
          <div class="f-head"><span class="f-ic" style="background:${c.accent};color:#fff;">${ICONS.dollar}</span><h4>Tuition Fees / Year</h4></div>
          <div class="f-big" style="color:${c.accentDark};">${esc(c.tuition)}</div>
          <p class="f-note">${esc(c.tuitionNote)}</p>
        </div>
        <div class="f-card highlight" style="border-color:${c.accent}40;background:${c.accentSoft}55;">
          <div class="f-head"><span class="f-ic" style="background:${c.accent};color:#fff;">${ICONS.home}</span><h4>Living Cost / Year</h4></div>
          <div class="f-big" style="color:${c.accentDark};">${esc(c.living)}</div>
          <p class="f-note">${esc(c.livingNote)}</p>
        </div>
        <div class="f-card">
          <div class="f-head"><span class="f-ic" style="background:${c.accentSoft};color:${c.accent};">${ICONS.checkCircle}</span><h4>Simple Entry Rules</h4></div>
          <ul>${renderBullets(c.requirements)}</ul>
        </div>
        <div class="f-card">
          <div class="f-head"><span class="f-ic" style="background:${c.accentSoft};color:${c.accent};">${ICONS.briefcase}</span><h4>Work &amp; Stay Options</h4></div>
          <ul>${renderBullets(c.work)}</ul>
        </div>
      </div>

      <div class="uni-box">
        <div class="uni-title" style="color:${c.accentDark};">
          <span class="uni-t-ic" style="background:${c.accent};">${ICONS.building}</span>
          Popular Universities &amp; Colleges in ${esc(c.name)}
        </div>
        <div class="uni-grid">${uniGrid}</div>
      </div>

      <div class="tip-strip" style="background:${c.accentSoft};border-left:4pt solid ${c.accent};">
        <span class="tip-ic" style="color:${c.accentDark};">${ICONS.lightbulb}</span>
        <span><strong style="color:${c.accentDark};">TESCA Tip:</strong> ${esc(c.tip)}</span>
      </div>
    </div>
    ${footerChrome(pageNum, `Study in ${esc(c.name)}`)}
  </section>`;
}

function buildChecklist(pageNum) {
  const cards = COMPANY.checklist
    .map(
      (g) => `
      <div class="chk-card ${g.color}">
        <div class="chk-head">
          <span class="chk-ic">${ICONS[g.icon]}</span>
          <h4>${esc(g.title)}</h4>
        </div>
        <ul>
          ${g.items.map((it) => `<li><span class="box"></span><span>${esc(it)}</span></li>`).join("")}
        </ul>
      </div>`
    )
    .join("");

  return `
  <!-- PAGE ${pageNum}: DOCUMENT CHECKLIST -->
  <section class="page">
    ${watermark(false)}
    ${headerChrome("Student Checklist")}
    <div class="p-body">
      <div class="kicker">Before You Visit Us</div>
      <h2 class="h2">Simple Document Checklist</h2>
      <div class="bar"></div>
      <p class="sub">Do not worry if you do not have every paper yet! Bring whatever you have to your free first chat — our team helps you prepare the rest.</p>

      <div class="chk-grid">${cards}</div>

      <div class="ready-box">
        <div class="r-left">
          <span class="mini-pill" style="background:#FFF5E6;color:#CC6E00;">Free First Consultation</span>
          <h3>Ready to Check Your Eligibility?</h3>
          <p>Walk into our Simada Naka or Mota Varachha office, or send your marksheets on WhatsApp. We reply fast and guide you step by step.</p>
        </div>
        <div class="r-right">
          <div class="r-cta"><small>WhatsApp / Call</small><b>${esc(COMPANY.phonePrimary)}</b></div>
          <div class="r-cta alt"><small>Second Number</small><b>${esc(COMPANY.phoneSecondary)}</b></div>
        </div>
      </div>

      <div class="compare-note" style="margin-top:auto;">
        <div class="note-icon">${ICONS.shield}</div>
        <p><strong>Important Disclaimer:</strong> All fees, living costs, intakes, work hours, and university lists in this brochure are approximate guides for 2026. Rules can change by embassy or university. Please confirm exact, latest details with your TESCA counsellor.</p>
      </div>
    </div>
    ${footerChrome(pageNum)}
  </section>`;
}

function buildBackCover() {
  const officesHtml = COMPANY.offices
    .map(
      (o) => `
      <div class="rb-office">
        <div class="rb-office-head">
          <span class="rb-pin">${ICONS.mapPin}</span>
          <h4>${esc(o.title)}</h4>
        </div>
        <p>${o.lines.map((l) => esc(String(l).replace(/,\s*$/, ""))).join(", ")}</p>
      </div>`
    )
    .join("");

  return `
  <!-- PAGE ${TOTAL_PAGES}: BACK COVER (Royal Midnight Bookend — Tight Charter + Consultation) -->
  <section class="page royal-back">
    <div class="rc-frame-outer" aria-hidden="true"></div>
    <div class="rc-frame-inner" aria-hidden="true">
      <span class="rc-corner tl"></span>
      <span class="rc-corner tr"></span>
      <span class="rc-corner bl"></span>
      <span class="rc-corner br"></span>
    </div>
    ${watermark(true)}

    <div class="rb-hero-top">
      <img src="assets/back-students-celebration.jpg" alt="Happy students celebrating on campus" class="rb-photo" />
      <div class="rb-photo-fade"></div>
      <div class="rb-top-bar">
        <div class="rc-logo-crest sm"><img src="assets/tesca-logo.png" alt="TESCA" /></div>
        <span class="rb-hours">${esc(COMPANY.hours)}</span>
      </div>
      <div class="rb-photo-caption">SINCE ${esc(COMPANY.since)} &nbsp;<em class="rc-red-dot">◆</em>&nbsp; 30,000+ Students Guided &nbsp;<em class="rc-red-dot">◆</em>&nbsp; 97% Visa Success</div>
      <div class="rb-gold-rule"></div>
    </div>

    <div class="rb-body">
      <div class="rb-charter-wrap">
        <div class="rb-section-kicker"><span></span>Our Charter<span></span></div>
        <div class="rb-charter-grid">
          <div class="rb-ch">
            <b>Vision</b>
            <p>India’s most trusted global education house.</p>
          </div>
          <div class="rb-ch">
            <b>Mission</b>
            <p>Honest counsel, spotless files, confident departures.</p>
          </div>
          <div class="rb-ch">
            <b>Core Values</b>
            <p>Integrity · Clarity<br />Care · Excellence</p>
          </div>
          <div class="rb-ch">
            <b>Goals</b>
            <p>100% transparent guidance for every family.</p>
          </div>
        </div>
      </div>

      <div class="rb-cta-head">
        <div class="rc-kicker" style="margin-bottom:2mm;">Private Consultation &nbsp;·&nbsp; Complimentary First Session</div>
        <h2 class="rb-h">Begin Your Global Journey</h2>
        <div class="rc-ornament" aria-hidden="true" style="margin:2.5mm auto 3.2mm;">
          <i class="t"></i><span>◆</span><i class="o"></i>
        </div>
        <p class="rb-lead">Visit either Surat office or message us on WhatsApp with your marksheets.</p>
      </div>

      <div class="rb-contact-row">
        <div class="rb-contact main">
          <span class="rb-c-ic orange">${ICONS.chat}</span>
          <div>
            <small>Call / WhatsApp</small>
            <b>${esc(COMPANY.phonePrimary)}</b>
            <span>${esc(COMPANY.phoneSecondary)}</span>
          </div>
        </div>
        <div class="rb-contact">
          <span class="rb-c-ic teal">${ICONS.send}</span>
          <div>
            <small>Email</small>
            <b class="rb-email">${esc(COMPANY.email)}</b>
            <span>Replies Mon–Sat</span>
          </div>
        </div>
        <div class="rb-contact">
          <span class="rb-c-ic white">${ICONS.globe}</span>
          <div>
            <small>Website</small>
            <b>${esc(COMPANY.website)}</b>
            <span>Guides &amp; Eligibility</span>
          </div>
        </div>
      </div>

      <div class="rb-offices">${officesHtml.replace('class="rb-office"', 'class="rb-office o-teal"').replace('class="rb-office"', 'class="rb-office o-orange"')}</div>

      <div class="rb-social">
        <span>◆</span>
        <span>${esc(COMPANY.socials)}</span>
        <span>◆</span>
      </div>
    </div>

    <div class="rc-foot">
      <span>© ${esc(COMPANY.year)} ${esc(COMPANY.name)}. All Rights Reserved.</span>
      <span class="rc-foot-ph">Fees &amp; visa rules may change — confirm latest details with our team.</span>
    </div>
  </section>`;
}

const CSS = `
  :root {
    --teal: #006B6B;
    --teal-dark: #004A4A;
    --teal-light: #0F9D9A;
    --teal-soft: #EAF6F6;
    --navy: #0B253A;
    --orange: #F08A00;
    --orange-dark: #CC6E00;
    --orange-soft: #FFF5E6;
    --ink: #1E293B;
    --muted: #64748B;
    --line: #E2E8F0;
    --soft: #F8FAFC;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  @page { size: A4 portrait; margin: 0; }

  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    color: var(--ink);
    background: #FFFFFF;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  svg { display: block; flex-shrink: 0; }

  .page {
    width: 210mm;
    height: 297mm;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    background: #FFFFFF;
    display: flex;
    flex-direction: column;
  }
  .page:last-child { page-break-after: auto; }

  /* Subtle watermark */
  .watermark-logo {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 150mm;
    height: auto;
    transform: translate(-50%, -50%) rotate(-30deg);
    opacity: 0.045;
    pointer-events: none;
    z-index: 2;
    user-select: none;
  }
  .watermark-logo.wm-dark {
    filter: brightness(0) invert(1);
    opacity: 0.075;
  }

  .c-top-accent {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 2.8mm;
    z-index: 6;
  }

  /* Interior chrome */
  .p-head {
    position: relative; z-index: 4;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 9.5mm 15mm 4.5mm 15mm;
    border-bottom: 1pt solid var(--line);
  }
  .p-head img { height: 8.5mm; width: auto; display: block; }
  .p-tag {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 7pt;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 1.6mm 4mm;
    border-radius: 30px;
  }

  .p-body {
    position: relative; z-index: 4;
    flex: 1;
    padding: 8mm 15mm 6mm 15mm;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .p-foot {
    position: relative; z-index: 4;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4mm 15mm 6mm 15mm;
    border-top: 0.75pt solid var(--line);
    font-size: 7pt;
    color: var(--muted);
  }
  .p-foot strong { color: var(--navy); }
  .pg {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-weight: 800;
    color: var(--teal);
    font-size: 7.5pt;
  }

  .kicker {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 7.5pt;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--orange-dark);
    margin-bottom: 1.8mm;
  }
  .h2 {
    font-family: 'Playfair Display', Georgia, serif;
    font-size: 24pt;
    font-weight: 800;
    color: var(--navy);
    line-height: 1.12;
    margin-bottom: 3mm;
  }
  .bar {
    width: 18mm;
    height: 1.4mm;
    background: linear-gradient(90deg, var(--orange), var(--teal));
    border-radius: 3px;
    margin-bottom: 4.5mm;
  }
  .sub {
    font-size: 9.8pt;
    color: var(--muted);
    line-height: 1.5;
    max-width: 162mm;
    margin-bottom: 6mm;
  }
  .photo {
    border-radius: 12px;
    overflow: hidden;
    border: 1pt solid var(--line);
    box-shadow: 0 8px 22px rgba(11, 37, 58, 0.1);
  }
  .photo img { width: 100%; height: 100%; object-fit: cover; display: block; }

  /* ===== PAGE 1: BRAND-ROYAL COVER (TESCA Navy #0B253A + Teal #006B6B + Orange #F08A00 + Crimson #E01010 micro) ===== */
  .royal-cover {
    background:
      radial-gradient(ellipse 115% 75% at 50% 18%, rgba(0, 107, 107, 0.92) 0%, rgba(0, 74, 74, 0.96) 44%, #0B253A 86%, #071A29 100%),
      #0B253A;
    color: #FFFFFF;
  }
  .rc-frame-outer {
    position: absolute; top: 5.5mm; left: 5.5mm; right: 5.5mm; bottom: 14.5mm; z-index: 5; pointer-events: none;
    border: 1.05pt solid rgba(240, 138, 0, 0.72);
  }
  .rc-frame-inner {
    position: absolute; top: 7.4mm; left: 7.4mm; right: 7.4mm; bottom: 16.4mm; z-index: 5; pointer-events: none;
    border: 0.5pt solid rgba(255, 255, 255, 0.28);
  }
  .rc-corner {
    position: absolute; width: 6.8mm; height: 6.8mm;
    border-color: #FFA938; border-style: solid;
  }
  .rc-corner.tl { top: -1px; left: -1px; border-width: 1.7pt 0 0 1.7pt; }
  .rc-corner.tr { top: -1px; right: -1px; border-width: 1.7pt 1.7pt 0 0; }
  .rc-corner.bl { bottom: -1px; left: -1px; border-width: 0 0 1.7pt 1.7pt; }
  .rc-corner.br { bottom: -1px; right: -1px; border-width: 0 1.7pt 1.7pt 0; }

  .rc-inner {
    position: relative; z-index: 4; flex: 1;
    display: flex; flex-direction: column;
    padding: 13.5mm 16mm 9.5mm 16mm;
  }
  .rc-head {
    display: flex; justify-content: space-between; align-items: center;
    padding-bottom: 5mm; border-bottom: 0.6pt solid rgba(255, 255, 255, 0.22);
    margin-bottom: 9.5mm;
  }
  .rc-logo-crest {
    position: relative; overflow: hidden;
    background: #FFFFFF; padding: 2.5mm 4.8mm 2.3mm 4.8mm; border-radius: 7px;
    border: 1pt solid rgba(255, 255, 255, 0.9);
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.32);
  }
  .rc-logo-crest::before {
    content: ""; position: absolute; top: 0; left: 0; right: 0; height: 2px;
    background: linear-gradient(90deg, #006B6B 0%, #006B6B 55%, #F08A00 55%, #F08A00 84%, #E01010 84%, #E01010 100%);
  }
  .rc-logo-crest img { height: 10.6mm; width: auto; display: block; }
  .rc-logo-crest.sm { padding: 2.1mm 4mm 1.9mm 4mm; }
  .rc-logo-crest.sm img { height: 9.2mm; }
  .rc-edition-wrap { text-align: right; }
  .rc-edition-top {
    display: block; font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 7.4pt; font-weight: 800; letter-spacing: 0.16em; color: #FFFFFF;
  }
  .rc-red-dot { font-style: normal; color: #FFA938; }
  .rc-edition-sub {
    display: block; font-family: 'Playfair Display', Georgia, serif; font-style: italic;
    font-size: 8.4pt; color: #B8E2E2; margin-top: 0.8mm;
  }

  .rc-title-block { text-align: center; margin-bottom: 8mm; }
  .rc-kicker {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.4pt; font-weight: 700;
    letter-spacing: 0.22em; text-transform: uppercase; color: #FFA938;
    margin-bottom: 3.5mm;
  }
  .rc-h1 {
    font-family: 'Playfair Display', Georgia, serif; font-size: 48pt; font-weight: 800;
    line-height: 1.02; color: #FFFFFF; letter-spacing: 0.005em;
  }
  .rc-h1 span { color: #FFA938; font-weight: 700; }
  .rc-ornament {
    display: flex; align-items: center; justify-content: center; gap: 3mm;
    width: 62mm; margin: 4.5mm auto 4mm;
  }
  .rc-ornament i { flex: 1; height: 1.2pt; border-radius: 2px; display: block; }
  .rc-ornament i.t { background: linear-gradient(90deg, transparent, #0F9D9A); }
  .rc-ornament i.o { background: linear-gradient(90deg, #F08A00, transparent); }
  .rc-ornament span { color: #E01010; background: #FFFFFF; border-radius: 50%; width: 3.6mm; height: 3.6mm; font-size: 5.5pt; display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
  .rc-lead {
    font-size: 10.6pt; line-height: 1.5; color: rgba(245, 250, 250, 0.9);
    max-width: 132mm; margin: 0 auto; letter-spacing: 0.01em;
  }

  .rc-photo-mat {
    padding: 2mm; border-radius: 11px;
    border: 1pt solid rgba(240, 138, 0, 0.72);
    background: linear-gradient(135deg, rgba(15, 157, 154, 0.25), rgba(11, 37, 58, 0.55));
    margin-bottom: 8.5mm;
    box-shadow: 0 18px 36px rgba(0, 0, 0, 0.42);
  }
  .rc-photo-wrap {
    position: relative; width: 100%; height: 92mm; border-radius: 7px; overflow: hidden;
  }
  .rc-photo-wrap img {
    width: 100%; height: 100%; object-fit: cover; object-position: center 24%; display: block;
    filter: contrast(1.04) saturate(1.0);
  }
  .rc-photo-vignette {
    position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(11, 37, 58, 0.16) 0%, transparent 45%, rgba(11, 37, 58, 0.44) 100%);
  }

  .rc-kpi-strip {
    display: grid; grid-template-columns: repeat(4, 1fr);
    border-top: 0.8pt solid rgba(240, 138, 0, 0.65);
    border-bottom: 0.8pt solid rgba(15, 157, 154, 0.65);
    padding: 4.2mm 0; margin-bottom: 7mm;
    background: rgba(255, 255, 255, 0.055);
  }
  .rc-kpi {
    text-align: center; border-right: 0.55pt solid rgba(255, 255, 255, 0.22); padding: 0 2mm;
  }
  .rc-kpi:last-child { border-right: none; }
  .rc-kpi b {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 20pt; font-weight: 800;
    color: #FFA938; display: block; line-height: 1.08;
  }
  .rc-kpi span {
    font-size: 6.4pt; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.12em; color: rgba(245, 250, 250, 0.82); display: block; margin-top: 1.2mm;
  }

  .rc-flags-block { margin-top: auto; }
  .rc-flags-label {
    display: flex; align-items: center; justify-content: center; gap: 3mm;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 6.4pt; font-weight: 700;
    letter-spacing: 0.2em; text-transform: uppercase; color: #B8E2E2; margin-bottom: 3.2mm;
  }
  .rc-flags-label span { width: 16mm; height: 0.6pt; background: rgba(15, 157, 154, 0.65); display: inline-block; }
  .rc-flags-grid {
    display: grid; grid-template-columns: repeat(7, 1fr); gap: 2.5mm 2mm;
  }
  .rc-flag {
    display: flex; align-items: center; gap: 1.5mm;
    font-size: 6.6pt; font-weight: 600; color: #FFFFFF;
    background: rgba(255, 255, 255, 0.065); border: 0.5pt solid rgba(15, 157, 154, 0.45);
    border-radius: 5px; padding: 1.2mm 1.5mm;
  }
  .rc-flag-svg {
    width: 5.6mm; height: 3.7mm; border-radius: 1.2px; overflow: hidden;
    border: 0.3pt solid rgba(255, 255, 255, 0.35); flex-shrink: 0;
  }
  .rc-flag-svg svg { width: 100%; height: 100%; }

  .rc-foot {
    position: relative; z-index: 4;
    border-top: 1.4pt solid #F08A00;
    background: #071A29; color: rgba(245, 250, 250, 0.88);
    display: flex; justify-content: space-between; align-items: center;
    padding: 4mm 16mm 5.2mm 16mm; font-size: 7.4pt; letter-spacing: 0.03em;
  }
  .rc-foot strong { color: #FFFFFF; }
  .rc-foot-ph { color: #FFA938; font-weight: 700; }

  /* ===== PAGE 2: ABOUT (COMPACT TESCA-BRAND HERITAGE CHARTER) ===== */
  .about-tight { padding-top: 7.5mm; padding-bottom: 5.5mm; }
  .split-about-royal {
    display: grid; grid-template-columns: 1.15fr 0.88fr; gap: 5.5mm;
    margin-bottom: 6.5mm; align-items: center;
  }
  .tight-lead { font-size: 9.6pt; line-height: 1.5; color: var(--ink); margin-bottom: 4.5mm; }
  .charter-2x2 {
    display: grid; grid-template-columns: 1fr 1fr; gap: 3.2mm;
  }
  .ch-card {
    background: #F5FAFA; border: 0.8pt solid #D9E8E8;
    border-top: 2.6pt solid #006B6B; border-radius: 9px;
    padding: 3.6mm 3.8mm;
  }
  .ch-card.c-orange { border-top-color: #F08A00; background: #FFFBF5; border-color: #F3DEC0; }
  .ch-card.c-navy { border-top-color: #0B253A; background: #F5F7FA; border-color: #D7E0E8; }
  .ch-card.c-red { border-top-color: #E01010; background: #FFF8F8; border-color: #F2D4D4; }
  .ch-head { display: flex; align-items: center; gap: 2mm; margin-bottom: 1.5mm; }
  .ch-ic {
    width: 6.4mm; height: 6.4mm; border-radius: 6px;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .ch-ic.teal { background: #006B6B; color: #FFFFFF; }
  .ch-ic.orange { background: #F08A00; color: #FFFFFF; }
  .ch-ic.navy { background: #0B253A; color: #FFFFFF; }
  .ch-ic.red { background: #E01010; color: #FFFFFF; }
  .ch-ic svg { width: 3.5mm; height: 3.5mm; }
  .ch-card h4 {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 9.4pt; font-weight: 800;
    color: #0B253A; letter-spacing: 0.01em;
  }
  .ch-card p { font-size: 8.1pt; color: #475569; line-height: 1.38; font-weight: 500; }
  .about-photo-royal { height: 74mm; border-color: #CBE0E0; }
  .royal-charts { display: grid; grid-template-columns: 0.88fr 1.22fr; gap: 5mm; margin-bottom: 6mm; flex: 1; }
  .royal-card { background: #F5FAFA; border: 0.85pt solid #D9E8E8; }
  .chart-card {
    background: var(--soft); border: 0.9pt solid var(--line); border-radius: 12px;
    padding: 5mm; display: flex; flex-direction: column; justify-content: space-between;
  }
  .chart-title {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.5pt; font-weight: 800;
    text-transform: uppercase; letter-spacing: 0.12em; color: #0B253A; margin-bottom: 2mm;
  }
  .chart-note { font-size: 7.7pt; color: var(--muted); line-height: 1.38; text-align: center; }
  .royal-quote {
    background: linear-gradient(90deg, #0B253A 0%, #006B6B 100%);
    border-left: 3.2pt solid #F08A00;
    color: #FFFFFF; border-radius: 9px; padding: 4mm 6mm;
    display: flex; align-items: center; gap: 3.5mm; font-size: 9.6pt; margin-top: auto;
  }
  .q-mark { font-family: 'Playfair Display', Georgia, serif; font-size: 24pt; color: #FFA938; line-height: 1; }

  /* ===== PAGE 3: SERVICES ===== */
  .srv-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; margin-bottom: 4.5mm; }
  .srv-card {
    background: #FFFFFF; border: 0.9pt solid var(--line); border-radius: 10px;
    padding: 3.1mm 3.6mm; border-top: 2.5pt solid var(--teal);
  }
  .srv-card.orange { border-top-color: var(--orange); }
  .srv-card.navy { border-top-color: var(--navy); }
  .srv-icon {
    width: 7.4mm; height: 7.4mm; border-radius: 7px;
    display: flex; align-items: center; justify-content: center;
    background: var(--teal-soft); color: var(--teal); margin-bottom: 1.8mm;
  }
  .srv-card.orange .srv-icon { background: var(--orange-soft); color: var(--orange-dark); }
  .srv-card.navy .srv-icon { background: #E8EDF2; color: var(--navy); }
  .srv-icon svg { width: 4mm; height: 4mm; }
  .srv-card h4 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 8.5pt; font-weight: 800; color: var(--navy); margin-bottom: 0.8mm; }
  .srv-card p { font-size: 7.2pt; color: var(--muted); line-height: 1.35; }

  .journey-box {
    background: var(--soft); border: 0.9pt solid var(--line); border-radius: 12px;
    padding: 3.5mm 4.5mm; margin-bottom: 4.5mm;
  }
  .journey-title {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.2pt; font-weight: 800;
    text-transform: uppercase; letter-spacing: 0.12em; color: var(--navy); margin-bottom: 2.8mm; text-align: center;
  }
  .journey-steps { display: flex; align-items: center; justify-content: space-between; gap: 2mm; }
  .j-step { flex: 1; text-align: center; background: #fff; border: 0.8pt solid var(--line); border-radius: 9px; padding: 2.6mm 2mm; }
  .j-num {
    width: 6.6mm; height: 6.6mm; border-radius: 50%; background: var(--teal); color: #fff;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 8.5pt; font-weight: 800;
    display: inline-flex; align-items: center; justify-content: center; margin-bottom: 1.1mm;
  }
  .j-num.o { background: var(--orange); }
  .j-step b { display: block; font-size: 8pt; color: var(--navy); }
  .j-step small { display: block; font-size: 6.5pt; color: var(--muted); margin-top: 0.4mm; }
  .j-arrow { font-weight: 800; color: var(--teal); font-size: 11pt; }

  .srv-banner {
    margin-top: 0;
    display: grid; grid-template-columns: 0.82fr 1.28fr; gap: 4.5mm; align-items: center;
    background: var(--teal-soft); border: 1pt solid #B8DADA; border-radius: 12px; padding: 3.6mm;
  }
  .srv-photo { height: 35mm; border-radius: 9px; }
  .mini-pill {
    display: inline-block; font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 6.3pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em;
    background: var(--teal); color: #fff; padding: 1.1mm 2.8mm; border-radius: 20px; margin-bottom: 1.6mm;
  }
  .srv-banner-text h3 { font-family: 'Playfair Display', Georgia, serif; font-size: 13pt; color: var(--navy); margin-bottom: 1.3mm; }
  .srv-banner-text p { font-size: 7.7pt; color: var(--ink); line-height: 1.4; margin-bottom: 2.2mm; }
  .srv-pills { display: flex; flex-wrap: wrap; gap: 1.8mm; }
  .srv-pills span {
    background: #FFFFFF; border: 0.75pt solid #B8DADA; color: var(--teal-dark);
    font-size: 6.8pt; font-weight: 700; padding: 1mm 2.6mm; border-radius: 20px;
  }

  /* ===== PAGE 4: COMPARISON TABLE ===== */
  .tbl-wrap { border: 1pt solid var(--line); border-radius: 12px; overflow: hidden; margin-bottom: 6mm; }
  .cmp-table { width: 100%; border-collapse: collapse; font-size: 8.1pt; }
  .cmp-table thead { background: var(--navy); color: #FFFFFF; }
  .cmp-table th {
    text-align: left; padding: 3.4mm 3.4mm;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7pt; font-weight: 800;
    text-transform: uppercase; letter-spacing: 0.08em;
  }
  .cmp-table td { padding: 2.9mm 3.2mm; border-bottom: 0.6pt solid var(--line); color: var(--ink); vertical-align: middle; }
  .cmp-table tr:last-child td { border-bottom: none; }
  .cmp-table tr.alt td { background: #F8FAFC; }
  .td-country { display: flex; align-items: center; gap: 2.4mm; }
  .tbl-flag { width: 6.8mm; height: 4.5mm; border-radius: 2px; overflow: hidden; border: 0.4pt solid #CBD5E1; flex-shrink: 0; }
  .tbl-flag svg { width: 100%; height: 100%; }
  .td-bold { font-weight: 700; }
  .tbl-pill {
    display: inline-block; padding: 1mm 2.6mm; border-radius: 20px;
    font-size: 7pt; font-weight: 700; white-space: nowrap;
  }
  .compare-note {
    display: flex; gap: 3mm; align-items: center;
    background: var(--orange-soft); border: 0.8pt solid #F5D099;
    border-radius: 10px; padding: 3.4mm 4.4mm; font-size: 7.9pt; color: #7C2D12; line-height: 1.45;
  }
  .note-icon { width: 6.5mm; height: 6.5mm; color: var(--orange-dark); flex-shrink: 0; }
  .note-icon svg { width: 100%; height: 100%; }

  /* ===== COUNTRY PAGE A: STORY & PROCESS ===== */
  .c-body { padding-top: 7mm; padding-bottom: 5.5mm; }
  .c-hero { display: grid; grid-template-columns: 1.04fr 0.96fr; gap: 6mm; margin-bottom: 5.5mm; align-items: center; }
  .c-flag-row { display: flex; align-items: center; gap: 2.8mm; margin-bottom: 1.5mm; }
  .c-flag-big { width: 11mm; height: 7.3mm; border-radius: 3px; overflow: hidden; border: 0.6pt solid #CBD5E1; box-shadow: 0 2px 6px rgba(0,0,0,0.12); display: inline-block; flex-shrink: 0; }
  .c-flag-big svg { width: 100%; height: 100%; }
  .c-kicker {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 8.2pt; font-weight: 800;
    letter-spacing: 0.14em; text-transform: uppercase;
  }
  .c-title {
    font-family: 'Playfair Display', Georgia, serif; font-size: 31pt; font-weight: 800;
    line-height: 1.06; margin-bottom: 2.5mm;
  }
  .c-bar { width: 20mm; height: 1.5mm; border-radius: 3px; margin-bottom: 3mm; }
  .c-tag { font-size: 9.5pt; color: var(--muted); line-height: 1.45; margin-bottom: 4.5mm; }

  .why-box { border: 1pt solid var(--line); border-radius: 12px; padding: 3.8mm 4.2mm; }
  .why-title {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 8pt; font-weight: 800;
    text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 2.8mm;
  }
  .why-item { display: flex; align-items: center; gap: 2.6mm; margin-bottom: 2.2mm; font-size: 8.2pt; font-weight: 600; color: var(--ink); }
  .why-item:last-child { margin-bottom: 0; }
  .why-ic {
    width: 6.8mm; height: 6.8mm; border-radius: 7px;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .why-ic svg { width: 3.7mm; height: 3.7mm; }

  .c-photo-frame {
    position: relative; width: 100%; height: 96mm;
    border-radius: 14px; overflow: hidden; border: 1.2pt solid var(--line);
    box-shadow: 0 10px 26px rgba(11, 37, 58, 0.14);
  }
  .c-photo-frame img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .c-photo-badge {
    position: absolute; bottom: 3.5mm; left: 3.5mm; color: #FFFFFF;
    padding: 1.6mm 3.4mm; border-radius: 20px;
    display: inline-flex; align-items: center; gap: 2mm;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.4pt; font-weight: 700;
    box-shadow: 0 4px 12px rgba(0,0,0,0.28);
  }
  .mini-fl { width: 4.8mm; height: 3.2mm; border-radius: 1.5px; overflow: hidden; display: inline-block; }
  .mini-fl svg { width: 100%; height: 100%; }

  .proc-section {
    background: var(--soft); border: 0.9pt solid var(--line); border-radius: 14px;
    padding: 5mm 5.2mm; flex: 1; display: flex; flex-direction: column;
  }
  .proc-head { display: flex; align-items: center; gap: 3mm; margin-bottom: 4.5mm; }
  .proc-ic {
    width: 8mm; height: 8mm; border-radius: 8px; color: #FFFFFF;
    display: flex; align-items: center; justify-content: center;
  }
  .proc-ic svg { width: 4.5mm; height: 4.5mm; }
  .proc-head h3 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 11.5pt; font-weight: 800; color: var(--navy); }
  .proc-count {
    margin-left: auto; font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 7pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em;
    padding: 1.3mm 3.2mm; border-radius: 20px;
  }
  .proc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; flex: 1; align-items: start; }
  .proc-col { position: relative; display: flex; flex-direction: column; justify-content: flex-start; gap: 3.2mm; }
  .proc-line { position: absolute; left: 7.4mm; top: 8mm; bottom: 8mm; width: 0.8mm; z-index: 0; border-radius: 2px; }
  .step-item {
    position: relative; z-index: 1;
    display: flex; align-items: center; gap: 2.8mm;
    background: #FFFFFF; border: 0.8pt solid var(--line); border-radius: 10px;
    padding: 3.1mm 3.4mm;
    min-height: 17.5mm;
    box-shadow: 0 2px 6px rgba(11, 37, 58, 0.04);
  }
  .step-item.step-end {
    border-style: dashed;
  }
  .step-num {
    width: 8.2mm; height: 8.2mm; min-width: 8.2mm; border-radius: 50%;
    color: #FFFFFF; font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 8.2pt; font-weight: 800;
    display: flex; align-items: center; justify-content: center;
  }
  .step-ic {
    width: 7.4mm; height: 7.4mm; min-width: 7.4mm; border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
  }
  .step-ic svg { width: 4mm; height: 4mm; }
  .step-txt b { display: block; font-size: 8.6pt; color: var(--navy); line-height: 1.25; }
  .step-txt span { display: block; font-size: 7.2pt; color: var(--muted); line-height: 1.32; margin-top: 0.4mm; }

  /* ===== COUNTRY PAGE B: QUICK FACTS ===== */
  .cf-head { display: flex; align-items: center; gap: 3.5mm; margin-bottom: 4.5mm; }
  .cf-title { font-family: 'Playfair Display', Georgia, serif; font-size: 26pt; font-weight: 800; line-height: 1.05; }
  .cs-banner {
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm;
    border-radius: 12px; padding: 4.2mm 5mm; color: #FFFFFF; margin-bottom: 5.5mm;
  }
  .cs-stat { border-right: 0.8pt solid rgba(255,255,255,0.28); padding-right: 3mm; }
  .cs-stat:last-child { border-right: none; padding-right: 0; }
  .cs-stat small { display: block; font-size: 6.7pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.86; margin-bottom: 1mm; }
  .cs-stat b { display: block; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 13.5pt; font-weight: 800; }

  .facts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; margin-bottom: 5.5mm; }
  .f-card {
    background: #FFFFFF; border: 0.9pt solid var(--line); border-radius: 11px;
    padding: 4.2mm 4.6mm;
  }
  .f-head { display: flex; align-items: center; gap: 2.6mm; margin-bottom: 2.6mm; }
  .f-ic {
    width: 7.8mm; height: 7.8mm; border-radius: 8px;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .f-ic svg { width: 4.2mm; height: 4.2mm; }
  .f-head h4 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 9pt; font-weight: 800; color: var(--navy); text-transform: uppercase; letter-spacing: 0.05em; }
  .f-card ul { list-style: none; display: flex; flex-direction: column; gap: 1.9mm; }
  .f-card li { display: flex; align-items: flex-start; gap: 2mm; font-size: 8pt; color: var(--ink); line-height: 1.4; }
  .li-dot { width: 1.6mm; height: 1.6mm; min-width: 1.6mm; border-radius: 50%; margin-top: 1.7mm; }
  .f-big { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 15.5pt; font-weight: 800; line-height: 1.2; margin-bottom: 1.5mm; }
  .f-note { font-size: 7.7pt; color: var(--muted); line-height: 1.42; }

  .uni-box {
    background: var(--soft); border: 0.9pt solid var(--line); border-radius: 12px;
    padding: 4.5mm 4.8mm; margin-bottom: 5mm; flex: 1; display: flex; flex-direction: column; justify-content: center;
  }
  .uni-title {
    display: flex; align-items: center; gap: 2.6mm;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 8.8pt; font-weight: 800;
    text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 3.5mm;
  }
  .uni-t-ic {
    width: 6.8mm; height: 6.8mm; border-radius: 7px; color: #FFFFFF;
    display: flex; align-items: center; justify-content: center;
  }
  .uni-t-ic svg { width: 3.8mm; height: 3.8mm; }
  .uni-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.8mm; }
  .uni-item {
    display: flex; align-items: center; gap: 2.2mm;
    background: #FFFFFF; border: 0.75pt solid var(--line); border-radius: 8px;
    padding: 2.8mm 3mm; font-size: 7.7pt; font-weight: 600; color: var(--navy); line-height: 1.28;
  }
  .uni-dot {
    width: 6mm; height: 6mm; min-width: 6mm; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
  }
  .uni-dot svg { width: 3.4mm; height: 3.4mm; }

  .tip-strip {
    display: flex; align-items: center; gap: 3mm;
    border-radius: 9px; padding: 3.4mm 4.5mm; font-size: 8.2pt; color: var(--ink); line-height: 1.42;
    margin-top: auto;
  }
  .tip-ic { width: 5.5mm; height: 5.5mm; flex-shrink: 0; }
  .tip-ic svg { width: 100%; height: 100%; }

  /* ===== PAGE 31: CHECKLIST ===== */
  .chk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin-bottom: 7mm; }
  .chk-card {
    background: #FFFFFF; border: 1pt solid var(--line); border-top: 3.2pt solid var(--teal);
    border-radius: 12px; padding: 5mm;
  }
  .chk-card.orange { border-top-color: var(--orange); }
  .chk-card.navy { border-top-color: var(--navy); }
  .chk-head { display: flex; align-items: center; gap: 2.8mm; margin-bottom: 3.5mm; }
  .chk-ic {
    width: 8.5mm; height: 8.5mm; border-radius: 9px; background: var(--teal-soft); color: var(--teal);
    display: flex; align-items: center; justify-content: center;
  }
  .chk-card.orange .chk-ic { background: var(--orange-soft); color: var(--orange-dark); }
  .chk-card.navy .chk-ic { background: #E8EDF2; color: var(--navy); }
  .chk-ic svg { width: 4.5mm; height: 4.5mm; }
  .chk-head h4 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 10pt; font-weight: 800; color: var(--navy); }
  .chk-card ul { list-style: none; display: flex; flex-direction: column; gap: 2.8mm; }
  .chk-card li { display: flex; align-items: center; gap: 2.6mm; font-size: 8.6pt; color: var(--ink); line-height: 1.38; }
  .box { width: 4.2mm; height: 4.2mm; min-width: 4.2mm; border: 1.3pt solid #94A3B8; border-radius: 3px; display: inline-block; }

  .ready-box {
    display: grid; grid-template-columns: 1.25fr 0.9fr; gap: 5mm; align-items: center;
    background: linear-gradient(135deg, var(--teal-dark), var(--teal)); color: #FFFFFF;
    border-radius: 14px; padding: 6mm; margin-bottom: 6mm;
  }
  .r-left h3 { font-family: 'Playfair Display', Georgia, serif; font-size: 19pt; margin-bottom: 2mm; }
  .r-left p { font-size: 8.8pt; line-height: 1.5; opacity: 0.92; }
  .r-right { display: flex; flex-direction: column; gap: 3mm; }
  .r-cta { background: rgba(255,255,255,0.14); border: 0.8pt solid rgba(255,255,255,0.28); border-radius: 10px; padding: 3.5mm 4.5mm; text-align: center; }
  .r-cta.alt { background: rgba(240,138,0,0.22); border-color: rgba(253,179,71,0.55); }
  .r-cta small { display: block; font-size: 6.5pt; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.85; margin-bottom: 0.8mm; }
  .r-cta b { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 12pt; }

  /* ===== PAGE 34: BRAND-ROYAL BACK COVER BOOKEND ===== */
  .royal-back {
    background:
      radial-gradient(ellipse 115% 75% at 50% 62%, rgba(0, 107, 107, 0.88) 0%, rgba(0, 74, 74, 0.95) 45%, #0B253A 86%, #071A29 100%),
      #0B253A;
    color: #FFFFFF;
  }
  .rb-hero-top {
    position: relative; width: 100%; height: 76mm; overflow: hidden; flex-shrink: 0;
    z-index: 2;
  }
  .rb-photo {
    width: 100%; height: 100%; object-fit: cover; object-position: center 28%; display: block;
    filter: contrast(1.04) saturate(1.0);
  }
  .rb-photo-fade {
    position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(11, 37, 58, 0.68) 0%, rgba(0, 74, 74, 0.24) 48%, rgba(11, 37, 58, 0.92) 100%);
  }
  .rb-top-bar {
    position: absolute; top: 10.5mm; left: 16mm; right: 16mm; z-index: 4;
    display: flex; justify-content: space-between; align-items: center;
  }
  .rb-hours {
    border: 0.8pt solid rgba(240, 138, 0, 0.78); background: rgba(11, 37, 58, 0.72);
    color: #FFA938; font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 6.8pt; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase;
    padding: 1.8mm 4mm; border-radius: 30px;
  }
  .rb-photo-caption {
    position: absolute; bottom: 5.5mm; left: 0; right: 0; text-align: center; z-index: 4;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7pt; font-weight: 800;
    letter-spacing: 0.18em; text-transform: uppercase; color: #FFFFFF;
  }
  .rb-gold-rule {
    position: absolute; bottom: 0; left: 7.4mm; right: 7.4mm; height: 1.6pt;
    background: linear-gradient(90deg, #006B6B 0%, #0F9D9A 38%, #E01010 50%, #F08A00 62%, #F08A00 100%);
    z-index: 5;
  }

  .rb-body {
    position: relative; z-index: 4; flex: 1;
    padding: 9.5mm 16mm 9.5mm 16mm;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .rb-charter-wrap { margin-bottom: 4mm; }
  .rb-section-kicker {
    display: flex; align-items: center; justify-content: center; gap: 3.5mm;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7pt; font-weight: 800;
    letter-spacing: 0.22em; text-transform: uppercase; color: #FFA938;
    margin-bottom: 4.5mm;
  }
  .rb-section-kicker span { width: 22mm; height: 0.6pt; background: rgba(15, 157, 154, 0.72); display: inline-block; }
  .rb-charter-grid {
    display: grid; grid-template-columns: repeat(4, 1fr);
    border-top: 1pt solid rgba(240, 138, 0, 0.72);
    border-bottom: 1pt solid rgba(15, 157, 154, 0.72);
    background: rgba(255, 255, 255, 0.055);
  }
  .rb-ch {
    padding: 5mm 3.4mm; text-align: center;
    border-right: 0.55pt solid rgba(255, 255, 255, 0.22);
  }
  .rb-ch:last-child { border-right: none; }
  .rb-ch b {
    display: block; font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 9.6pt; font-weight: 800; color: #FFA938;
    margin-bottom: 1.8mm; letter-spacing: 0.06em; text-transform: uppercase;
  }
  .rb-ch p {
    font-size: 7.5pt; line-height: 1.42; color: rgba(245, 250, 250, 0.9);
  }

  .rb-cta-head { text-align: center; margin: 2mm 0; }
  .rb-h {
    font-family: 'Playfair Display', Georgia, serif; font-size: 31pt; font-weight: 800;
    color: #FFFFFF; line-height: 1.06; letter-spacing: 0.005em;
  }
  .rb-lead {
    font-size: 9.6pt; color: rgba(245, 250, 250, 0.86); max-width: 130mm; margin: 0 auto; line-height: 1.45;
  }

  .rb-contact-row { display: grid; grid-template-columns: 1.05fr 1.25fr 0.9fr; gap: 3.5mm; }
  .rb-contact {
    display: flex; align-items: center; gap: 2.8mm;
    background: rgba(255, 255, 255, 0.065);
    border: 0.7pt solid rgba(15, 157, 154, 0.55);
    border-radius: 9px; padding: 3.8mm 3.4mm;
  }
  .rb-contact.main {
    background: rgba(240, 138, 0, 0.16);
    border-color: rgba(255, 169, 56, 0.85);
  }
  .rb-c-ic {
    width: 8mm; height: 8mm; min-width: 8mm; border-radius: 7px;
    display: flex; align-items: center; justify-content: center;
  }
  .rb-c-ic.orange { background: #F08A00; color: #FFFFFF; }
  .rb-c-ic.teal { background: #0F9D9A; color: #FFFFFF; }
  .rb-c-ic.white { background: #FFFFFF; color: #0B253A; }
  .rb-c-ic svg { width: 4.1mm; height: 4.1mm; }
  .rb-contact small {
    display: block; font-size: 6pt; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.12em; color: #FFA938;
  }
  .rb-contact b {
    display: block; font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 9pt; font-weight: 700; color: #FFFFFF; margin-top: 0.5mm;
  }
  .rb-contact b.rb-email { font-size: 6.35pt; white-space: nowrap; }
  .rb-contact > div > span {
    display: block; font-size: 6.8pt; color: rgba(245, 250, 250, 0.76); margin-top: 0.4mm;
  }

  .rb-offices { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
  .rb-office {
    border: 0.65pt solid rgba(255, 255, 255, 0.22);
    border-left: 3pt solid #0F9D9A;
    background: rgba(255, 255, 255, 0.055);
    border-radius: 7px; padding: 3.6mm 4.2mm;
  }
  .rb-office.o-orange { border-left-color: #F08A00; }
  .rb-office-head { display: flex; align-items: center; gap: 2mm; margin-bottom: 1.4mm; }
  .rb-pin { width: 4.2mm; height: 4.2mm; color: #FFA938; flex-shrink: 0; }
  .rb-office.o-teal .rb-pin { color: #5EEAD4; }
  .rb-pin svg { width: 100%; height: 100%; }
  .rb-office h4 {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.4pt; font-weight: 800;
    letter-spacing: 0.1em; text-transform: uppercase; color: #FFFFFF;
  }
  .rb-office p { font-size: 7.8pt; line-height: 1.46; color: rgba(245, 250, 250, 0.84); }

  .rb-social {
    display: flex; align-items: center; justify-content: center; gap: 3.5mm;
    padding: 2.8mm 4mm; font-size: 7.4pt; letter-spacing: 0.05em;
    color: rgba(245, 250, 250, 0.85);
    border-top: 0.5pt solid rgba(255, 255, 255, 0.2);
  }
  .rb-social span:first-child, .rb-social span:last-child { color: #FFA938; font-size: 7pt; }
`;

function buildHtml() {
  const countryPages = COUNTRIES.map((c, idx) => {
    const pageA = 5 + idx * 2;
    const pageB = pageA + 1;
    return buildCountryPageA(c, idx, pageA) + buildCountryPageB(c, idx, pageB);
  }).join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TESCA Visa Consultancy — Study Abroad &amp; Country Process Brochure (${COMPANY.year})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Playfair+Display:wght@700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>${CSS}</style>
</head>
<body>
${buildCover()}
${buildAbout()}
${buildServices()}
${buildComparisonTable()}
${countryPages}
${buildChecklist(TOTAL_PAGES - 1)}
${buildBackCover()}
</body>
</html>`;
}

function findBrowser() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  return candidates.find((p) => fs.existsSync(p));
}

fs.writeFileSync(HTML_PATH, buildHtml(), "utf8");
console.log(`Wrote HTML (${(fs.statSync(HTML_PATH).size / 1024).toFixed(1)} KB): ${HTML_PATH}`);

const browser = findBrowser();
if (!browser) {
  console.error("No Chrome or Edge executable found for PDF export.");
  process.exit(1);
}

const fileUrl = `file:///${HTML_PATH.replace(/\\/g, "/")}`;
console.log(`Exporting PDF using: ${browser}`);
const res = spawnSync(
  browser,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--no-pdf-header-footer",
    "--virtual-time-budget=12000",
    `--print-to-pdf=${PDF_PATH}`,
    fileUrl,
  ],
  { stdio: "inherit" }
);

if (res.status !== 0 || !fs.existsSync(PDF_PATH)) {
  console.error("PDF export failed with status", res.status);
  process.exit(1);
}

const mb = (fs.statSync(PDF_PATH).size / (1024 * 1024)).toFixed(2);
console.log(`Exported PDF (${mb} MB): ${PDF_PATH}`);
