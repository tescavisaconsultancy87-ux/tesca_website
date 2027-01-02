/**
 * TESCA Visa Consultancy — Free Google Business Profile Review Auto-Reply
 * Runtime: Google Apps Script (100% Free, Serverless inside Google Sheets)
 *
 * Setup:
 * 1. Open Google Sheets -> Extensions -> Apps Script.
 * 2. Paste this file as Code.gs and paste appsscript.json in Project Settings -> "Show appsscript.json".
 * 3. Link your approved Google Cloud Project Number under Project Settings -> GCP Project.
 * 4. Add Script Properties under Project Settings -> Script Properties:
 *    - GROQ_API_KEY (primary)
 *    - AGENTROUTER_API_KEY (optional backup)
 *    - NVIDIA_NIM_API_KEY (optional backup)
 * 5. Reload the Sheet -> menu "TESCA Auto-Reply" -> run Setup, Discover Locations, and Dry Run first!
 */

const CONFIG = {
  SHEET_NAME: "Review Auto-Reply Log",
  DRY_RUN: true, // Keep TRUE for first test! Change to false once you verify drafts in the Sheet.
  ALERT_EMAIL: "tescavisaconsultancy87@gmail.com",
  AUTO_REPLY_MIN_STARS: 4, // Auto-reply only to 4★ and 5★. 1–3★ are held for human approval + email alert.
  MIN_DELAY_HOURS: 4, // Minimum natural wait after review creation before posting
  MAX_DELAY_HOURS: 18, // Maximum random wait window
  MAX_POSTS_PER_RUN: 5, // Safety cap per 30-min cycle
  GROQ_MODEL: "openai/gpt-oss-120b",
  AGENTROUTER_MODEL: "gpt-4o-mini",
  NVIDIA_NIM_MODEL: "meta/llama-3.3-70b-instruct",
  LANGUAGE_WEIGHTS: { en: 0.6, gu: 0.2, hi: 0.2 }, // Matches TESCA admin review-replies auto-mix
};

const HEADERS = [
  "Review Resource Name", // A (unique key: accounts/.../locations/.../reviews/...)
  "Branch / Location",    // B
  "Reviewer Name",        // C
  "Stars",                // D
  "Review Comment",       // E
  "Review Created At",    // F
  "Language",             // G
  "Draft / Posted Reply", // H
  "Send After (IST)",     // I
  "Status",               // J (WAITING_DELAY | NEEDS_HUMAN_REVIEW | APPROVED | POSTED | DRY_RUN | SKIPPED | ERROR)
  "Processed At",         // K
  "Notes",                // L
];

const STAR_MAP = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("TESCA Auto-Reply")
    .addItem("1. Setup Sheet", "setupSheet")
    .addItem("2. Test Discover Branches", "testDiscoverLocations")
    .addItem("3. Run Check & Reply Now", "syncAndAutoReply")
    .addItem("4. Post APPROVED Rows Now", "postApprovedRows")
    .addSeparator()
    .addItem("5. Enable 30-Min Auto Trigger", "installTrigger")
    .addItem("Disable Auto Trigger", "removeTriggers")
    .addToUi();
}

function setupSheet() {
  const sheet = getOrCreateSheet_();
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.getRange(1, 1, 1, HEADERS.length)
    .setFontWeight("bold")
    .setBackground("#006B6B")
    .setFontColor("#FFFFFF");
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(1, 200);
  sheet.setColumnWidth(2, 180);
  sheet.setColumnWidth(3, 140);
  sheet.setColumnWidth(4, 65);
  sheet.setColumnWidth(5, 280);
  sheet.setColumnWidth(8, 340);
  sheet.setColumnWidth(10, 150);
  SpreadsheetApp.getActive().toast("Sheet initialized! Next: Test Discover Branches.", "TESCA Auto-Reply", 5);
}

function testDiscoverLocations() {
  const locations = discoverAllLocations_();
  const msg = locations.length
    ? "Found " + locations.length + " branch(es):\n" + locations.map(l => "• " + l.title + " (" + l.v4Path + ")").join("\n")
    : "No GBP locations found. Confirm API access (300 QPM) and Owner/Manager role.";
  Logger.log(msg);
  SpreadsheetApp.getUi().alert(msg);
}

function installTrigger() {
  removeTriggers();
  ScriptApp.newTrigger("syncAndAutoReply").timeBased().everyMinutes(30).create();
  SpreadsheetApp.getActive().toast("30-minute auto-reply trigger installed!", "TESCA Auto-Reply", 5);
}

function removeTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === "syncAndAutoReply") ScriptApp.deleteTrigger(t);
  });
}

/**
 * Main scheduled job:
 * 1. Fetches all unanswered reviews across every TESCA GBP branch.
 * 2. Drafts natural replies (EN/GU/HI auto-mix) and assigns a random wait window.
 * 3. Posts 4–5★ replies once their Send After time passes (unless DRY_RUN is true).
 * 4. Holds 1–3★ reviews for human approval and emails ALERT_EMAIL.
 */
function syncAndAutoReply() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return; // Avoid overlapping runs

  try {
    const sheet = getOrCreateSheet_();
    if (sheet.getLastRow() === 0) setupSheet();

    const rowIndexMap = buildExistingRowMap_(sheet);
    const locations = discoverAllLocations_();
    const now = new Date();
    let postedThisRun = 0;

    // 1. Pull latest unanswered reviews into sheet
    locations.forEach(loc => {
      const reviews = fetchReviews_(loc.v4Path);
      reviews.forEach(review => {
        const reviewName = review.name; // accounts/{a}/locations/{l}/reviews/{r}
        if (!reviewName) return;

        // Already replied directly on Google? Skip or mark POSTED.
        if (review.reviewReply && review.reviewReply.comment) {
          if (rowIndexMap[reviewName]) {
            const row = rowIndexMap[reviewName];
            sheet.getRange(row, 10).setValue("ALREADY_REPLIED");
          }
          return;
        }

        // Skip if already logged in Sheet
        if (rowIndexMap[reviewName]) return;

        const stars = STAR_MAP[review.starRating] || 0;
        const reviewerName = cleanReviewerName_(review.reviewer && review.reviewer.displayName);
        const comment = sanitizeText_(review.comment || "", 400);
        const createdAt = review.createTime ? new Date(review.createTime) : now;
        const language = pickLanguage_(comment);

        const draft = generateReply_({ reviewerName, comment, stars, language });
        const delayMs = randomBetween_(CONFIG.MIN_DELAY_HOURS, CONFIG.MAX_DELAY_HOURS) * 60 * 60 * 1000;
        const sendAfter = new Date(Math.max(createdAt.getTime() + delayMs, now.getTime()));

        let status = "WAITING_DELAY";
        if (stars > 0 && stars < CONFIG.AUTO_REPLY_MIN_STARS) {
          status = "NEEDS_HUMAN_REVIEW";
          sendLowStarAlert_(loc.title, reviewerName, stars, comment, draft);
        }

        const newRow = [
          safeCell_(reviewName),
          safeCell_(loc.title),
          safeCell_(reviewerName || "Google User"),
          stars,
          safeCell_(comment || "(Star-only review)"),
          createdAt,
          language.toUpperCase(),
          safeCell_(draft),
          sendAfter,
          status,
          "",
          CONFIG.DRY_RUN ? "DRY_RUN mode active" : "",
        ];
        sheet.appendRow(newRow);
        rowIndexMap[reviewName] = sheet.getLastRow();
      });
    });

    // 2. Process queued rows ready to send
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) return;

    const data = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    for (let i = 0; i < data.length; i++) {
      if (postedThisRun >= CONFIG.MAX_POSTS_PER_RUN) break;

      const rowNum = i + 2;
      const reviewName = String(data[i][0] || "").trim();
      const stars = Number(data[i][3] || 0);
      const replyText = String(data[i][7] || "").trim();
      const sendAfter = data[i][8] instanceof Date ? data[i][8] : new Date(data[i][8]);
      const status = String(data[i][9] || "").trim();

      const readyToPost =
        status === "APPROVED" ||
        (status === "WAITING_DELAY" &&
          stars >= CONFIG.AUTO_REPLY_MIN_STARS &&
          sendAfter <= now);

      if (!readyToPost || !reviewName || !replyText) continue;

      if (CONFIG.DRY_RUN) {
        sheet.getRange(rowNum, 10).setValue("DRY_RUN");
        sheet.getRange(rowNum, 11).setValue(now);
        sheet.getRange(rowNum, 12).setValue("Would post reply now (set DRY_RUN=false to go live)");
        postedThisRun++;
        continue;
      }

      try {
        postReply_(reviewName, replyText);
        sheet.getRange(rowNum, 10).setValue("POSTED");
        sheet.getRange(rowNum, 11).setValue(now);
        sheet.getRange(rowNum, 12).setValue("Live reply posted via GBP API");
        postedThisRun++;
      } catch (err) {
        sheet.getRange(rowNum, 10).setValue("ERROR");
        sheet.getRange(rowNum, 12).setValue(safeCell_(String(err.message || err).slice(0, 200)));
      }
    }
  } finally {
    lock.releaseLock();
  }
}

/**
 * Manually triggers posting for any rows you marked Status = APPROVED (e.g., after editing a 1–3★ draft).
 */
function postApprovedRows() {
  const sheet = getOrCreateSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;

  const data = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  let count = 0;

  for (let i = 0; i < data.length; i++) {
    const rowNum = i + 2;
    const status = String(data[i][9] || "").trim();
    if (status !== "APPROVED") continue;

    const reviewName = String(data[i][0] || "").trim();
    const replyText = String(data[i][7] || "").trim();
    if (!reviewName || !replyText) continue;

    if (CONFIG.DRY_RUN) {
      sheet.getRange(rowNum, 12).setValue("DRY_RUN is ON — set DRY_RUN=false to publish approved rows.");
      continue;
    }

    try {
      postReply_(reviewName, replyText);
      sheet.getRange(rowNum, 10).setValue("POSTED");
      sheet.getRange(rowNum, 11).setValue(new Date());
      sheet.getRange(rowNum, 12).setValue("Approved reply posted");
      count++;
    } catch (err) {
      sheet.getRange(rowNum, 10).setValue("ERROR");
      sheet.getRange(rowNum, 12).setValue(safeCell_(String(err.message || err).slice(0, 200)));
    }
  }

  SpreadsheetApp.getActive().toast("Processed " + count + " approved reply(s).", "TESCA Auto-Reply", 5);
}

// ==================== GOOGLE BUSINESS PROFILE API HELPERS ====================

function discoverAllLocations_() {
  const token = ScriptApp.getOAuthToken();
  const accountsRes = gbpFetch_("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", "get", token);
  const accounts = accountsRes.accounts || [];
  const results = [];

  accounts.forEach(acc => {
    const accName = acc.name; // accounts/123456789
    const url = "https://mybusinessbusinessinformation.googleapis.com/v1/" + accName +
      "/locations?readMask=name,title&pageSize=100";
    const locRes = gbpFetch_(url, "get", token);
    (locRes.locations || []).forEach(loc => {
      // Combine accounts/{accId} + locations/{locId} for v4 reviews endpoint
      results.push({
        title: loc.title || loc.name,
        v4Path: accName + "/" + loc.name,
      });
    });
  });

  return results;
}

function fetchReviews_(v4LocationPath) {
  const token = ScriptApp.getOAuthToken();
  const url = "https://mybusiness.googleapis.com/v4/" + v4LocationPath + "/reviews?pageSize=50&orderBy=updateTime%20desc";
  const res = gbpFetch_(url, "get", token);
  return res.reviews || [];
}

function postReply_(reviewName, commentText) {
  const token = ScriptApp.getOAuthToken();
  const url = "https://mybusiness.googleapis.com/v4/" + reviewName + "/reply";
  gbpFetch_(url, "put", token, { comment: commentText });
}

function gbpFetch_(url, method, token, bodyObj) {
  const opts = {
    method: method,
    headers: { Authorization: "Bearer " + token },
    muteHttpExceptions: true,
  };
  if (bodyObj) {
    opts.contentType = "application/json";
    opts.payload = JSON.stringify(bodyObj);
  }
  const res = UrlFetchApp.fetch(url, opts);
  const code = res.getResponseCode();
  const text = res.getContentText();
  if (code < 200 || code >= 300) {
    throw new Error("GBP API HTTP " + code + ": " + text.slice(0, 240));
  }
  return text ? JSON.parse(text) : {};
}

// ==================== AI REPLY GENERATION (MULTI-PROVIDER FALLBACK) ====================
// Fallback order: Groq -> AgentRouter -> NVIDIA NIM -> template.

function generateReply_(opts) {
  const props = PropertiesService.getScriptProperties();
  const prompt = buildPrompts_(opts);
  const messages = [
    { role: "system", content: prompt.system },
    { role: "user", content: prompt.user },
  ];

  const providers = [];

  const groqKey = props.getProperty("GROQ_API_KEY");
  if (groqKey) {
    providers.push({
      name: "Groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      headers: { Authorization: "Bearer " + groqKey },
      payload: {
        model: CONFIG.GROQ_MODEL,
        messages: messages,
        temperature: 0.85,
        max_tokens: 600,
      },
    });
  }

  const agentRouterKey = props.getProperty("AGENTROUTER_API_KEY");
  if (agentRouterKey) {
    providers.push({
      name: "AgentRouter",
      url: "https://co.agentrouter.org/v1/chat/completions",
      headers: { Authorization: "Bearer " + agentRouterKey },
      payload: {
        model: props.getProperty("AGENTROUTER_MODEL") || CONFIG.AGENTROUTER_MODEL,
        messages: messages,
        temperature: 0.85,
        max_tokens: 600,
      },
    });
  }

  const nvidiaKey = props.getProperty("NVIDIA_NIM_API_KEY");
  if (nvidiaKey) {
    providers.push({
      name: "NVIDIA NIM",
      url: "https://integrate.api.nvidia.com/v1/chat/completions",
      headers: { Authorization: "Bearer " + nvidiaKey },
      payload: {
        model: props.getProperty("NVIDIA_NIM_MODEL") || CONFIG.NVIDIA_NIM_MODEL,
        messages: messages,
        temperature: 0.85,
        max_tokens: 600,
      },
    });
  }

  for (let i = 0; i < providers.length; i++) {
    const p = providers[i];
    try {
      const res = UrlFetchApp.fetch(p.url, {
        method: "post",
        contentType: "application/json",
        headers: p.headers,
        muteHttpExceptions: true,
        payload: JSON.stringify(p.payload),
      });
      if (res.getResponseCode() === 200) {
        const json = JSON.parse(res.getContentText());
        const out = ((json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content) || "")
          .replace(/^["'“”]+|["'“”]+$/g, "")
          .trim();
        if (out) return out;
      } else {
        Logger.log(p.name + " HTTP " + res.getResponseCode() + ": " + res.getContentText().slice(0, 160));
      }
    } catch (e) {
      Logger.log(p.name + " fallback: " + e);
    }
  }

  return getFallbackReply_(opts);
}

function buildPrompts_(opts) {
  const hasName = Boolean(opts.reviewerName);
  const langRule =
    opts.language === "gu"
      ? "Write the ENTIRE reply in native Gujarati Unicode script (ગુજરાતી). Keep nouns like TESCA Visa Consultancy, IELTS, PTE natural."
      : opts.language === "hi"
        ? "Write the ENTIRE reply in native Hindi Devanagari Unicode script (हिन्दी). Keep nouns like TESCA Visa Consultancy, IELTS, PTE natural."
        : "Write in warm, natural Indian English (concise and genuine, never stiff corporate PR).";

  const toneRule =
    opts.stars > 0 && opts.stars < CONFIG.AUTO_REPLY_MIN_STARS
      ? "This is a negative or mixed review. Acknowledge their concern empathetically without arguing, apologize for any inconvenience, and invite them to contact +91 98241 52731 or tescavisaconsultancy87@gmail.com so our Surat team can resolve it promptly."
      : "Thank them warmly, reference anything specific they mentioned without inventing facts, and naturally mention TESCA Visa Consultancy, Surat / Gujarat for local trust.";

  const system =
    'You write Google Business Profile owner replies on behalf of "TESCA Visa Consultancy" in Surat, Gujarat, India.\n' +
    (hasName ? '- Address the reviewer by exact name: "' + opts.reviewerName + '".\n' : '- Do NOT invent a name or say "Dear Customer".\n') +
    "- " + toneRule + "\n" +
    "- " + langRule + "\n" +
    "- Length: 30 to 50 words (2 to 3 clear sentences).\n" +
    '- Forbidden: clichés ("valuable feedback", "strive to exceed"), hashtags, bullet points, em-dashes, quotes. Output ONLY the reply text.';

  const user =
    "Stars: " + opts.stars + "/5\n" +
    (hasName ? "Reviewer Name: " + opts.reviewerName + "\n" : "") +
    "Review Comment: " + (opts.comment || "(No text, star rating only)");

  return { system: system, user: user };
}

function getFallbackReply_(opts) {
  const n = opts.reviewerName ? ", " + opts.reviewerName : "";
  if (opts.stars > 0 && opts.stars < CONFIG.AUTO_REPLY_MIN_STARS) {
    return "Thank you for sharing your experience" + n + ". We are sorry it fell short of expectations. Please reach our Surat office at +91 98241 52731 or tescavisaconsultancy87@gmail.com so our senior team can look into this directly and help resolve it.";
  }
  if (opts.language === "gu") {
    return "તમારા પ્રોત્સાહક પ્રતિભાવ બદલ ખૂબ ખૂબ આભાર" + n + "! TESCA Visa Consultancy (સુરત) પર વિશ્વાસ મૂક્યો તેનો અમને આનંદ છે. આગળની ઉજ્જવળ સફર માટે અનેક શુભેચ્છાઓ!";
  }
  if (opts.language === "hi") {
    return "आपके बेहतरीन रिव्यू के लिए बहुत-बहुत धन्यवाद" + n + "! सूरत में TESCA Visa Consultancy पर भरोसा करने के लिए हम आभारी हैं. आपके उज्ज्वल भविष्य की शुभकामनाएँ!";
  }
  return "Thank you so much for your kind review" + n + "! We truly appreciate your trust in TESCA Visa Consultancy here in Surat, Gujarat. Wishing you great success ahead, and reach out anytime we can support you again.";
}

// ==================== UTILITIES & SAFETY ====================

function sendLowStarAlert_(branch, reviewerName, stars, comment, draft) {
  const subject = "[Action Needed] " + stars + "★ Google Review at " + branch;
  const body =
    "A " + stars + "-star review was detected and HELD (not auto-posted).\n\n" +
    "Branch: " + branch + "\n" +
    "Reviewer: " + (reviewerName || "Google User") + "\n" +
    "Review: " + (comment || "(No comment)") + "\n\n" +
    "Suggested Draft Reply:\n" + draft + "\n\n" +
    "To publish: open your Sheet, review/edit the draft in Column H, set Column J to APPROVED, and click TESCA Auto-Reply -> Post APPROVED Rows Now.";
  MailApp.sendEmail(CONFIG.ALERT_EMAIL, subject, body);
}

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  return sheet;
}

function buildExistingRowMap_(sheet) {
  const map = {};
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return map;
  const names = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < names.length; i++) {
    const key = String(names[i][0] || "").trim();
    if (key) map[key] = i + 2;
  }
  return map;
}

function pickLanguage_(comment) {
  if (/[\u0A80-\u0AFF]/.test(comment)) return "gu";
  if (/[\u0900-\u097F]/.test(comment)) return "hi";
  const r = Math.random();
  if (r < CONFIG.LANGUAGE_WEIGHTS.en) return "en";
  if (r < CONFIG.LANGUAGE_WEIGHTS.en + CONFIG.LANGUAGE_WEIGHTS.gu) return "gu";
  return "hi";
}

function cleanReviewerName_(name) {
  return String(name || "").replace(/[^\p{L}\p{N}\s.'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60);
}

function sanitizeText_(text, maxLen) {
  return String(text || "").replace(/\s+/g, " ").trim().slice(0, maxLen || 400);
}

function safeCell_(val) {
  const s = String(val || "");
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; // Prevent Google Sheet formula injection
}

function randomBetween_(min, max) {
  return min + Math.random() * (max - min);
}
