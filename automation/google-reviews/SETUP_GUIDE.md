# Free Google Review Auto-Reply — Setup Guide (TESCA)

Cost: **₹0 / $0 forever** (Google Business Profile API is free, Google Apps Script + Sheets are free, and your existing Groq API key is already set up).

---

## Step 1: Unlock Google's Free Business Profile API Access (One-Time, ~1–2 Weeks Approval)
Google requires manual allowlisting before any script can read or reply to reviews:
1. Open [Google Cloud Console](https://console.cloud.google.com/) signed in as the **Owner/Manager** of TESCA's Google Business Profile (`tescavisaconsultancy87@gmail.com`).
2. Create a new project (e.g., `tesca-gbp-autoreply`) and copy the **Project Number** (numbers only, e.g., `123456789012`).
3. Enable these 3 APIs inside **APIs & Services → Library**:
   - **My Business Account Management API**
   - **My Business Business Information API**
   - **Google My Business API** (if visible in your project; otherwise included via GBP Basic Access approval)
4. Open the [Google Business Profile API Contact Form](https://support.google.com/business/contact/api_default) *(or via the [official prerequisites page](https://developers.google.com/my-business/content/prereqs#request-access))*.
   - Select **"Application for Basic API Access"**.
   - Enter your **Project Number**, live website (`https://tescavisa.com`), and explain that you are automating review replies for your own verified Surat branches.
5. Check **IAM & Admin → Quotas** in Google Cloud Console:
   - `0 QPM` = still pending.
   - **`300 QPM`** = approved and ready!

*(Requirements: GBP verified and active 60+ days, official website listed, Owner/Manager email.)*

---

## Step 2: Create the Google Sheet + Apps Script (5 Minutes)
1. Create a new blank **Google Sheet** named `TESCA Google Review Auto-Reply`.
2. Go to **Extensions → Apps Script**.
3. Open **Project Settings** (gear icon):
   - Check **"Show `appsscript.json` manifest file in editor"**.
   - Under **Google Cloud Platform (GCP) Project**, click **Change project** and paste your approved **Project Number** from Step 1. *(This is critical so Apps Script uses your 300 QPM quota!)*
   - Under **Script Properties**, add (automatic fallback runs in this order whenever a provider hits rate limits):
     - `GROQ_API_KEY` → primary (`openai/gpt-oss-120b`, from your website's Cloudflare secrets / `.env`).
     - `AGENTROUTER_API_KEY` *(optional)* → backup router ([AgentRouter](https://agentrouter.org/), optional `AGENTROUTER_MODEL`).
     - `NVIDIA_NIM_API_KEY` *(optional)* → backup free prototyping endpoint ([NVIDIA Build](https://build.nvidia.com/), optional `NVIDIA_NIM_MODEL`).
4. Back in **Editor**:
   - Replace `Code.gs` with [Code.gs](./Code.gs).
   - Replace `appsscript.json` with [appsscript.json](./appsscript.json).
   - Click **Save**.

---

## Step 3: Authorize, Test Safely & Go Live
1. Refresh your Google Sheet. A new menu **`TESCA Auto-Reply`** appears at the top.
2. Click **`TESCA Auto-Reply → 1. Setup Sheet`**.
3. Click **`TESCA Auto-Reply → 2. Test Discover Branches`** and approve the Google OAuth prompt. Confirm it lists both your **Simada Naka** and **Mota Varachha** branches.
4. Click **`TESCA Auto-Reply → 3. Run Check & Reply Now`**.
   - Because `DRY_RUN: true` by default, it will **NOT** post live yet — it populates every unanswered review with an AI-generated reply (English / Gujarati / Hindi mix) and random `Send After` time (4–18 hrs later) so you can inspect the quality first.
5. Once happy with the drafts, open `Code.gs`, change `DRY_RUN: true` to **`DRY_RUN: false`**, save, and click **`TESCA Auto-Reply → 5. Enable 30-Min Auto Trigger`**.

---

## Safety Rules Built In
- **4★ & 5★ reviews:** Wait a random **4–18 hours** after posting, then automatically reply in **60% English / 20% Gujarati / 20% Hindi** (matching native script if the reviewer wrote in Gujarati or Hindi).
- **1★ to 3★ reviews:** **NEVER auto-posted.** Drafts an empathetic recovery reply, marks status `NEEDS_HUMAN_REVIEW`, and sends an immediate email alert to `tescavisaconsultancy87@gmail.com`. After editing, set Status to `APPROVED` and click **`4. Post APPROVED Rows Now`**.
- **Duplicate & formula protection:** Tracks every review by its unique GBP resource name, prevents overlapping runs with `LockService`, and neutralizes spreadsheet formula injection.
- **No scraping / no paid software / no ban risk:** Uses Google's official API only.
