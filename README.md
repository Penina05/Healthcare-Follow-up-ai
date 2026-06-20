# FollowUp AI

**From visit note → patient tasks, reminders, and follow-up schedule.**

Doctors often say: *"Repeat labs in 4 weeks. Follow up in 6 weeks. Start medication tomorrow."* Patients forget. FollowUp AI listens to the visit note and automatically creates actionable reminders.

## Demo

```bash
cd followup-ai
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

1. Pick a **synthetic sample note** (iron deficiency, diabetes, post-op knee, etc.)
2. Click **Follow-Up Plan** in the visit notes panel
3. Review extracted **tasks**, **timing**, and interactive **checklist**
4. Click **Send email to patient** — includes visit results and follow-up dates

## Patient email

After generating a plan:

- **Preview email** — see the formatted message before sending
- **Send email to patient** — delivers results + follow-up schedule + checklist

**Demo mode (no setup):** uses a test inbox and gives you a **preview link** to open the email in your browser.

**Real emails:** copy `.env.example` to `.env.local` and set SMTP (Gmail example):

```
EMAIL_FROM="Your Clinic <you@gmail.com>"
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=your-gmail-app-password
```

Use your own email as the patient address to test delivery.

## Example

**Input (PLAN section):**

> Start ferrous sulfate 325 mg daily. Repeat CBC in 4 weeks. Schedule follow-up in 6 weeks.

**Output:**

- Medication reminder (start tomorrow / daily)
- CBC lab reminder (4 weeks)
- Appointment reminder (6 weeks)
- Patient-friendly checklist

## Data & privacy

- **No real patient data.** All demo patients are fictional (`SYN-xxxxx` MRNs).
- Sample notes are MTSamples-style synthetic narratives.
- Designed to plug into [Synthea](https://synthetichealth.github.io/synthea/) FHIR exports and [Health Canada DPD](https://www.canada.ca/en/health-canada/services/drugs-health-products/drug-products/drug-product-database/what-data-extract-drug-product-database.html) for medication enrichment.

## LLM mode (optional)

Copy `.env.example` to `.env.local` and set:

```
GEMINI_API_KEY=your-google-ai-key
```

Without an API key, a **rule-based extractor** runs locally — ideal for hackathon demos with no network dependency. When configured, **Google Gemini** (2.5 Pro with fallbacks) enhances follow-up plan extraction.

## Stack

- Next.js 14 (App Router)
- TypeScript
- Recharts — lab trend sparklines
- `/api/extract` — note → structured follow-up plan JSON (Gemini or rules)

## Hackathon pitch angles

| Why it wins | Detail |
|-------------|--------|
| Real problem | Care plan adherence gap after every visit |
| Easy demo | One click: note → reminders + checklist |
| Uses LLMs | Optional Gemini extraction with rules fallback |
| Safe data | Synthea / MTSamples synthetic records only |

## License

MIT — demo / educational use.
