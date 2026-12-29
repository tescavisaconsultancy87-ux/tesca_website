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
      <div class="cov-flag">
        <div class="cov-flag-svg">${FLAGS[c.flag]}</div>
        <span>${esc(c.name.replace("United Kingdom", "UK").replace("United States", "USA").replace("New Zealand", "NZ").replace("Dubai / UAE", "Dubai"))}</span>
      </div>`
  ).join("");

  const kpisHtml = COMPANY.kpis
    .map(
      (k) => `
      <div class="cov-kpi">
        <b>${esc(k.value)}</b>
        <span>${esc(k.label)}</span>
      </div>`
    )
    .join("");

  return `
  <!-- PAGE 1: COVER (Simple & Sober Editorial) -->
  <section class="page cover-sober">
    <div class="cs-top-rule"></div>
    ${watermark(false)}
    <div class="cs-inner">
      <div class="cs-head">
        <img src="assets/tesca-logo.png" alt="TESCA Visa Consultancy" class="cs-logo" />
        <span class="cs-edition">Study Abroad Guide &nbsp;•&nbsp; ${esc(COMPANY.year)}</span>
      </div>

      <div class="cs-title-block">
        <div class="cs-kicker">${COUNTRIES.length} Study Destinations &nbsp;•&nbsp; Since ${esc(COMPANY.since)}</div>
        <h1 class="cs-h1">Study Abroad<br /><span>Country Guide</span></h1>
        <div class="cs-accent-rule"></div>
        <p class="cs-lead">
          Simple step-by-step visa process, fees, intakes, and colleges — written in plain English for students and families.
        </p>
      </div>

      <div class="cs-photo-wrap">
        <img src="assets/cover-indian-campus.jpg" alt="Indian students walking on a university campus" />
      </div>

      <div class="cs-kpi-strip">${kpisHtml}</div>

      <div class="cs-flags-block">
        <div class="cs-flags-label">Destinations Included</div>
        <div class="cs-flags-grid">${flagsHtml}</div>
      </div>
    </div>

    <div class="cs-foot">
      <span><strong>${esc(COMPANY.website)}</strong> &nbsp;•&nbsp; Simada Naka &amp; Mota Varachha, Surat</span>
      <span>${esc(COMPANY.phonePrimary)} &nbsp;|&nbsp; ${esc(COMPANY.phoneSecondary)}</span>
    </div>
  </section>`;
}

function buildAbout() {
  return `
  <!-- PAGE 2: ABOUT TESCA -->
  <section class="page">
    ${watermark(false)}
    ${headerChrome("01 • About TESCA")}
    <div class="p-body">
      <div class="kicker">Trusted Since ${esc(COMPANY.since)}</div>
      <h2 class="h2">About TESCA Visa Consultancy</h2>
      <div class="bar"></div>

      <div class="split-about">
        <div>
          <p class="lead-p">
            For over <strong>21 years</strong>, we have helped students and families in Surat and across Gujarat
            move abroad safely. We explain every step in plain words, check every paper carefully,
            and stay with you until you reach your campus.
          </p>
          <div class="mvp-stack">
            <div class="mvp-card">
              <div class="mvp-icon teal">${ICONS.target}</div>
              <div>
                <h4>Our Mission</h4>
                <p>Make study abroad and visas simple, honest, and stress-free for every family.</p>
              </div>
            </div>
            <div class="mvp-card">
              <div class="mvp-icon orange">${ICONS.eye}</div>
              <div>
                <h4>Our Vision</h4>
                <p>Be the most trusted guide for students dreaming of a global degree and career.</p>
              </div>
            </div>
            <div class="mvp-card">
              <div class="mvp-icon navy">${ICONS.trophy}</div>
              <div>
                <h4>Our Success</h4>
                <p>30,000+ happy students, a 97% visa success rate, and 4.9★ Google reviews.</p>
              </div>
            </div>
          </div>
        </div>
        <div class="photo about-photo">
          <img src="assets/about-counselling-new.jpg" alt="TESCA counselling session" />
        </div>
      </div>

      <div class="charts-row">
        <div class="chart-card">
          <div class="chart-title">Visa Success Rate</div>
          <div style="display:flex;align-items:center;justify-content:center;flex:1;">
            <svg width="168" height="168" viewBox="0 0 180 180">
              <circle cx="90" cy="90" r="68" fill="none" stroke="#E2E8F0" stroke-width="18"/>
              <circle cx="90" cy="90" r="68" fill="none" stroke="#006B6B" stroke-width="18"
                stroke-linecap="round" stroke-dasharray="414 427" transform="rotate(-90 90 90)"/>
              <text x="90" y="88" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="34" font-weight="800" fill="#0B253A">97%</text>
              <text x="90" y="109" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="10.5" font-weight="700" fill="#006B6B" letter-spacing="0.8">APPROVAL RATE</text>
            </svg>
          </div>
          <p class="chart-note">Careful file checks and honest advice help families feel confident.</p>
        </div>

        <div class="chart-card">
          <div class="chart-title">Students Guided — 21+ Years of Growth</div>
          <svg viewBox="0 0 360 155" width="100%" style="margin:auto 0;">
            <line x1="28" y1="126" x2="340" y2="126" stroke="#CBD5E1" stroke-width="1.2"/>
            <line x1="28" y1="90" x2="340" y2="90" stroke="#E2E8F0" stroke-width="0.9" stroke-dasharray="3 3"/>
            <line x1="28" y1="54" x2="340" y2="54" stroke="#E2E8F0" stroke-width="0.9" stroke-dasharray="3 3"/>
            <rect x="46" y="104" width="46" height="22" rx="6" fill="#94A3B8"/>
            <rect x="122" y="82" width="46" height="44" rx="6" fill="#0F9D9A"/>
            <rect x="198" y="54" width="46" height="72" rx="6" fill="#006B6B"/>
            <rect x="274" y="24" width="46" height="102" rx="6" fill="#F08A00"/>
            <text x="69" y="98" text-anchor="middle" font-size="10" font-weight="700" fill="#475569">Start</text>
            <text x="145" y="76" text-anchor="middle" font-size="10" font-weight="700" fill="#006B6B">Growing</text>
            <text x="221" y="48" text-anchor="middle" font-size="10" font-weight="700" fill="#006B6B">Trusted</text>
            <text x="297" y="17" text-anchor="middle" font-size="11" font-weight="800" fill="#CC6E00">30,000+</text>
            <text x="69" y="143" text-anchor="middle" font-size="10" font-weight="700" fill="#0B253A">2005</text>
            <text x="145" y="143" text-anchor="middle" font-size="10" font-weight="700" fill="#0B253A">2012</text>
            <text x="221" y="143" text-anchor="middle" font-size="10" font-weight="700" fill="#0B253A">2019</text>
            <text x="297" y="143" text-anchor="middle" font-size="10" font-weight="700" fill="#0B253A">2026</text>
          </svg>
          <p class="chart-note">Two Surat offices (Simada Naka &amp; Mota Varachha) backing every student file.</p>
        </div>
      </div>

      <div class="quote-strip">
        <span class="q-mark">&ldquo;</span>
        <span><strong>Your dream. Our guidance. A bright global future.</strong> — Team TESCA</span>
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
      (o, i) => `
      <div class="bc-addr ${i === 1 ? "orange" : "teal"}">
        <div class="bc-addr-head">
          <span class="bc-pin">${ICONS.mapPin}</span>
          <h4>${esc(o.title)}</h4>
        </div>
        <p>${o.lines.map(esc).join("<br />")}</p>
      </div>`
    )
    .join("");

  return `
  <!-- PAGE ${TOTAL_PAGES}: BACK COVER (Warm Cream & Teal Editorial — Distinct from Partner Brochure) -->
  <section class="page back-v2">
    <div class="bc-hero-top">
      <img src="assets/back-students-celebration.jpg" alt="Happy Indian and international students celebrating on campus" class="bc-photo" />
      <div class="bc-photo-fade"></div>
      <div class="bc-top-bar">
        <div class="bc-logo-white"><img src="assets/tesca-logo.png" alt="TESCA" /></div>
        <span class="bc-pill-hours">${esc(COMPANY.hours)}</span>
      </div>
      <div class="bc-photo-tag">
        <span class="bc-tag-dot"></span>
        <span>30,000+ Students Placed &nbsp;•&nbsp; <strong>Your Turn Next!</strong></span>
      </div>
      <svg class="bc-wave" viewBox="0 0 1200 72" preserveAspectRatio="none">
        <path d="M0,44 C320,86 780,-4 1200,36 L1200,72 L0,72 Z" fill="#FCFBF8"/>
      </svg>
    </div>

    <div class="bc-sheet">
      ${watermark(false)}
      <div class="bc-content">
        <div class="bc-kicker">Free First Consultation</div>
        <h2 class="bc-h">Talk to Us for Free Today</h2>
        <div class="bc-bar"></div>
        <p class="bc-lead">
          Call, WhatsApp, or walk into either of our Surat offices. Bring your marksheets
          and we will guide you honestly, step by step — in the simplest way possible.
        </p>

        <div class="bc-contact-row">
          <div class="bc-contact-item main">
            <span class="bc-c-ic">${ICONS.chat}</span>
            <div>
              <small>Call / WhatsApp</small>
              <b>${esc(COMPANY.phonePrimary)}</b>
              <span>${esc(COMPANY.phoneSecondary)}</span>
            </div>
          </div>
          <div class="bc-contact-item">
            <span class="bc-c-ic teal">${ICONS.send}</span>
            <div>
              <small>Email Us</small>
              <b class="bc-email">${esc(COMPANY.email)}</b>
              <span>Quick reply Mon–Sat</span>
            </div>
          </div>
          <div class="bc-contact-item">
            <span class="bc-c-ic navy">${ICONS.globe}</span>
            <div>
              <small>Website</small>
              <b>${esc(COMPANY.website)}</b>
              <span>Free guides &amp; tools</span>
            </div>
          </div>
        </div>

        <div class="bc-offices">${officesHtml}</div>

        <div class="bc-social-strip">
          <span class="bc-social-ic">${ICONS.sparkle}</span>
          <span>Follow Us: &nbsp;<strong>${esc(COMPANY.socials)}</strong></span>
        </div>
      </div>
    </div>

    <div class="bc-foot">
      <span>© ${esc(COMPANY.year)} ${esc(COMPANY.name)}. All Rights Reserved.</span>
      <span>Fees &amp; visa rules may change — always confirm with our team.</span>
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

  /* ===== PAGE 1: COVER (SIMPLE & SOBER EDITORIAL) ===== */
  .cover-sober { background: #FFFFFF; color: var(--navy); }
  .cs-top-rule {
    position: absolute; top: 0; left: 0; right: 0; height: 2.8mm; z-index: 6;
    background: linear-gradient(90deg, var(--navy) 0%, var(--teal) 72%, var(--orange) 100%);
  }
  .cs-inner {
    position: relative; z-index: 4; flex: 1;
    display: flex; flex-direction: column;
    padding: 13mm 17mm 7mm 17mm;
  }
  .cs-head {
    display: flex; justify-content: space-between; align-items: center;
    padding-bottom: 5mm; border-bottom: 0.75pt solid #E2E8F0; margin-bottom: 10mm;
  }
  .cs-logo { height: 13mm; width: auto; display: block; }
  .cs-edition {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.4pt; font-weight: 700;
    letter-spacing: 0.14em; text-transform: uppercase; color: #475569;
  }
  .cs-title-block { margin-bottom: 9mm; }
  .cs-kicker {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.8pt; font-weight: 700;
    letter-spacing: 0.16em; text-transform: uppercase; color: var(--teal);
    margin-bottom: 3mm;
  }
  .cs-h1 {
    font-family: 'Playfair Display', Georgia, serif; font-size: 46pt; font-weight: 800;
    line-height: 1.04; color: var(--navy); margin-bottom: 4.5mm; letter-spacing: -0.01em;
  }
  .cs-h1 span { color: var(--teal-dark); font-weight: 700; }
  .cs-accent-rule {
    width: 24mm; height: 1.2mm; border-radius: 2px;
    background: var(--orange); margin-bottom: 4.5mm;
  }
  .cs-lead {
    font-size: 11pt; line-height: 1.55; color: #475569; max-width: 142mm;
  }

  .cs-photo-wrap {
    width: 100%; height: 98mm; border-radius: 10px; overflow: hidden;
    border: 0.9pt solid #E2E8F0; margin-bottom: 8.5mm;
    box-shadow: 0 8px 24px rgba(11,37,58,0.08);
  }
  .cs-photo-wrap img {
    width: 100%; height: 100%; object-fit: cover; object-position: center 24%; display: block;
  }

  .cs-kpi-strip {
    display: grid; grid-template-columns: repeat(4, 1fr);
    border-top: 0.75pt solid #CBD5E1; border-bottom: 0.75pt solid #CBD5E1;
    padding: 4.5mm 0; margin-bottom: 7mm;
  }
  .cov-kpi {
    text-align: center; border-right: 0.7pt solid #E2E8F0; padding: 0 2mm;
  }
  .cov-kpi:last-child { border-right: none; }
  .cov-kpi b {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 19pt; font-weight: 800;
    color: var(--navy); display: block; line-height: 1.1;
  }
  .cov-kpi span {
    font-size: 6.6pt; font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.08em; color: #64748B; display: block; margin-top: 1.1mm;
  }

  .cs-flags-block { margin-top: auto; }
  .cs-flags-label {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 6.6pt; font-weight: 700;
    letter-spacing: 0.14em; text-transform: uppercase; color: #64748B; margin-bottom: 3mm;
  }
  .cs-flags-grid {
    display: grid; grid-template-columns: repeat(7, 1fr); gap: 2.8mm 2mm;
  }
  .cov-flag {
    display: flex; align-items: center; gap: 1.6mm;
    font-size: 6.8pt; font-weight: 600; color: #334155;
  }
  .cov-flag-svg {
    width: 6.2mm; height: 4.1mm; border-radius: 1.5px; overflow: hidden;
    border: 0.4pt solid #CBD5E1; flex-shrink: 0;
  }
  .cov-flag-svg svg { width: 100%; height: 100%; }

  .cs-foot {
    position: relative; z-index: 4;
    background: var(--navy); color: rgba(255,255,255,0.92);
    display: flex; justify-content: space-between; align-items: center;
    padding: 4.2mm 17mm; font-size: 7.6pt; letter-spacing: 0.02em;
  }
  .cs-foot strong { color: #FFFFFF; }

  /* ===== PAGE 2: ABOUT ===== */
  .split-about { display: grid; grid-template-columns: 1.12fr 0.92fr; gap: 6mm; margin-bottom: 7mm; align-items: stretch; }
  .lead-p { font-size: 9.8pt; line-height: 1.58; color: var(--ink); margin-bottom: 5mm; }
  .mvp-stack { display: flex; flex-direction: column; gap: 3.5mm; }
  .mvp-card {
    display: flex; gap: 3.5mm; align-items: flex-start;
    background: var(--soft); border: 0.8pt solid var(--line); border-radius: 10px; padding: 3.8mm 4.2mm;
  }
  .mvp-icon {
    width: 9mm; height: 9mm; min-width: 9mm; border-radius: 9px;
    display: flex; align-items: center; justify-content: center;
  }
  .mvp-icon svg { width: 4.8mm; height: 4.8mm; }
  .mvp-icon.teal { background: var(--teal-soft); color: var(--teal); }
  .mvp-icon.orange { background: var(--orange-soft); color: var(--orange-dark); }
  .mvp-icon.navy { background: #E8EDF2; color: var(--navy); }
  .mvp-card h4 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 9.4pt; font-weight: 800; color: var(--navy); margin-bottom: 0.8mm; }
  .mvp-card p { font-size: 8.2pt; color: var(--muted); line-height: 1.42; }
  .about-photo { height: 100%; min-height: 92mm; }
  .charts-row { display: grid; grid-template-columns: 0.85fr 1.25fr; gap: 5mm; margin-bottom: 6mm; flex: 1; }
  .chart-card {
    background: var(--soft); border: 0.9pt solid var(--line); border-radius: 12px;
    padding: 5mm; display: flex; flex-direction: column; justify-content: space-between;
  }
  .chart-title {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.8pt; font-weight: 800;
    text-transform: uppercase; letter-spacing: 0.1em; color: var(--navy); margin-bottom: 2mm;
  }
  .chart-note { font-size: 7.8pt; color: var(--muted); line-height: 1.4; text-align: center; }
  .quote-strip {
    background: linear-gradient(90deg, var(--navy), var(--teal-dark));
    color: #fff; border-radius: 10px; padding: 4mm 6mm;
    display: flex; align-items: center; gap: 3.5mm; font-size: 9.8pt; margin-top: auto;
  }
  .q-mark { font-family: 'Playfair Display', Georgia, serif; font-size: 24pt; color: #FDB347; line-height: 1; }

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

  /* ===== PAGE 32: BACK COVER (WARM CREAM & TEAL V2) ===== */
  .back-v2 { background: #FCFBF8; color: var(--navy); }
  .bc-hero-top {
    position: relative; width: 100%; height: 122mm; overflow: hidden; flex-shrink: 0;
  }
  .bc-photo { width: 100%; height: 100%; object-fit: cover; object-position: center 32%; display: block; }
  .bc-photo-fade {
    position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(0,59,61,0.58) 0%, rgba(0,59,61,0.12) 45%, rgba(0,59,61,0.68) 100%);
  }
  .bc-top-bar {
    position: absolute; top: 10mm; left: 15mm; right: 15mm; z-index: 3;
    display: flex; justify-content: space-between; align-items: center;
  }
  .bc-logo-white {
    background: #FFFFFF; padding: 2.6mm 4.8mm; border-radius: 9px;
    box-shadow: 0 8px 20px rgba(0,0,0,0.22);
  }
  .bc-logo-white img { height: 11mm; width: auto; display: block; }
  .bc-pill-hours {
    background: rgba(255,255,255,0.92); color: var(--teal-dark);
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.2pt; font-weight: 800;
    letter-spacing: 0.08em; text-transform: uppercase; padding: 2mm 4.4mm; border-radius: 30px;
  }
  .bc-photo-tag {
    position: absolute; bottom: 16mm; left: 15mm; z-index: 3;
    background: rgba(255,255,255,0.96); color: var(--navy);
    border-radius: 30px; padding: 2.2mm 4.8mm;
    display: inline-flex; align-items: center; gap: 2.2mm;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 8.2pt; font-weight: 600;
    box-shadow: 0 8px 22px rgba(0,0,0,0.2);
  }
  .bc-tag-dot { width: 2.6mm; height: 2.6mm; border-radius: 50%; background: var(--orange); }
  .bc-photo-tag strong { color: var(--teal-dark); font-weight: 800; }
  .bc-wave { position: absolute; bottom: -1px; left: 0; width: 100%; height: 16mm; z-index: 3; display: block; }

  .bc-sheet {
    position: relative; flex: 1; padding: 4mm 15mm 7mm 15mm;
    display: flex; flex-direction: column; justify-content: center;
  }
  .bc-content { position: relative; z-index: 4; }
  .bc-kicker {
    display: inline-block; background: var(--orange-soft); color: var(--orange-dark);
    border: 0.8pt solid #F5D099;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 7.2pt; font-weight: 800;
    letter-spacing: 0.14em; text-transform: uppercase; padding: 1.5mm 4mm; border-radius: 30px;
    margin-bottom: 3.5mm;
  }
  .bc-h {
    font-family: 'Playfair Display', Georgia, serif; font-size: 32pt; font-weight: 800;
    color: var(--navy); line-height: 1.08; margin-bottom: 3mm;
  }
  .bc-bar {
    width: 22mm; height: 1.6mm; border-radius: 3px;
    background: linear-gradient(90deg, var(--orange), var(--teal)); margin-bottom: 4mm;
  }
  .bc-lead { font-size: 10pt; line-height: 1.55; color: #475569; max-width: 158mm; margin-bottom: 6.5mm; }

  .bc-contact-row { display: grid; grid-template-columns: 1fr 1.25fr 0.9fr; gap: 3.5mm; margin-bottom: 5.5mm; }
  .bc-contact-item {
    display: flex; align-items: center; gap: 3mm;
    background: #FFFFFF; border: 1pt solid var(--line); border-radius: 12px;
    padding: 3.8mm 3.6mm;
    box-shadow: 0 3px 10px rgba(11,37,58,0.04);
  }
  .bc-contact-item.main { background: var(--teal-soft); border-color: #96CBCB; }
  .bc-c-ic {
    width: 8.5mm; height: 8.5mm; min-width: 8.5mm; border-radius: 9px;
    background: var(--orange); color: #FFFFFF;
    display: flex; align-items: center; justify-content: center;
  }
  .bc-c-ic.teal { background: var(--teal); }
  .bc-c-ic.navy { background: var(--navy); }
  .bc-c-ic svg { width: 4.4mm; height: 4.4mm; }
  .bc-contact-item small { display: block; font-size: 6.3pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
  .bc-contact-item b { display: block; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 9.2pt; font-weight: 800; color: var(--navy); margin-top: 0.5mm; }
  .bc-contact-item b.bc-email { font-size: 6.4pt; white-space: nowrap; }
  .bc-contact-item > div > span { display: block; font-size: 7pt; color: #475569; margin-top: 0.4mm; }

  .bc-offices { display: grid; grid-template-columns: 1fr 1fr; gap: 4.5mm; margin-bottom: 5.5mm; }
  .bc-addr {
    background: #FFFFFF; border: 1pt solid var(--line); border-top: 3.2pt solid var(--teal);
    border-radius: 12px; padding: 4.6mm 5mm;
    box-shadow: 0 3px 10px rgba(11,37,58,0.04);
  }
  .bc-addr.orange { border-top-color: var(--orange); }
  .bc-addr-head { display: flex; align-items: center; gap: 2.2mm; margin-bottom: 2mm; }
  .bc-pin { width: 4.8mm; height: 4.8mm; color: var(--teal); flex-shrink: 0; }
  .bc-addr.orange .bc-pin { color: var(--orange-dark); }
  .bc-pin svg { width: 100%; height: 100%; }
  .bc-addr h4 {
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 8.4pt; font-weight: 800;
    text-transform: uppercase; letter-spacing: 0.07em; color: var(--navy);
  }
  .bc-addr p { font-size: 8.6pt; line-height: 1.54; color: #475569; }

  .bc-social-strip {
    display: flex; align-items: center; justify-content: center; gap: 2.4mm;
    background: #F1F5F9; border: 0.8pt solid #E2E8F0; border-radius: 10px;
    padding: 3.4mm 5mm; font-size: 7.7pt; color: #334155;
  }
  .bc-social-ic { width: 4.6mm; height: 4.6mm; color: var(--orange-dark); flex-shrink: 0; }
  .bc-social-ic svg { width: 100%; height: 100%; }

  .bc-foot {
    background: var(--teal-dark); color: rgba(255,255,255,0.88);
    display: flex; justify-content: space-between; align-items: center;
    padding: 4.2mm 15mm; font-size: 7.2pt;
  }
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
