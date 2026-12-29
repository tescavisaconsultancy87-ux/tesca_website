import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const PK = path.join(ROOT, "partner-kit");
const OUT_DIR = path.join(PK, "no-watermark");

fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => fs.existsSync(p));

if (!browser) {
  console.error("No Chrome or Edge executable found.");
  process.exit(1);
}

const jobs = [
  { src: "agreement.html", html: "agreement.html", pdf: "TESCA-Partnership-Agreement.pdf" },
  { src: "brochure.html", html: "brochure.html", pdf: "TESCA-Partnership-Brochure.pdf" },
  { src: "study-abroad-brochure.html", html: "study-abroad-brochure.html", pdf: "TESCA-Study-Abroad-Brochure.pdf" },
];

for (const job of jobs) {
  let content = fs.readFileSync(path.join(PK, job.src), "utf8");
  // Remove watermark img tags
  content = content.replace(/^[ \t]*<img[^>]*class="[^"]*watermark-logo[^"]*"[^>]*\/?>[ \t]*\r?\n?/gm, "");
  // Remove watermark CSS comments and rules (handles grouped selectors like .cover .watermark-logo, .back-cover .watermark-logo)
  content = content.replace(/[ \t]*\/\*[^*]*watermark[^*]*\*\/\s*/gi, "");
  content = content.replace(/[ \t]*\.cover\s+\.watermark-logo,[\s\S]*?\{[^}]*\}\s*/g, "");
  content = content.replace(/[ \t]*\.watermark-logo[^{]*\{[^}]*\}\s*/g, "");
  // Point relative asset paths to ../assets/ so all photos and logos load cleanly
  content = content.replace(/src="assets\//g, 'src="../assets/');

  const outHtml = path.join(OUT_DIR, job.html);
  const outPdf = path.join(OUT_DIR, job.pdf);
  fs.writeFileSync(outHtml, content, "utf8");

  const leftovers = (content.match(/watermark-logo|tesca-logo-transparent/g) || []).length;
  console.log(`${job.html}: saved (${(content.length / 1024).toFixed(1)} KB), watermark refs left: ${leftovers}`);

  const url = "file:///" + outHtml.replace(/\\/g, "/");
  const res = spawnSync(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--no-pdf-header-footer",
      "--virtual-time-budget=12000",
      `--print-to-pdf=${outPdf}`,
      url,
    ],
    { stdio: "pipe" }
  );
  if (res.status !== 0 || !fs.existsSync(outPdf)) {
    console.error(`Failed exporting ${job.pdf}:`, res.stderr?.toString());
    process.exit(1);
  }
  console.log(`${job.pdf}: exported (${(fs.statSync(outPdf).size / 1048576).toFixed(2)} MB)`);
}
