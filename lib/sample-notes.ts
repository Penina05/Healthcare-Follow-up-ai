import type { SampleNote } from "./types";

/** Synthetic clinical notes — fictional patients only (MTSamples-style narratives). */
export const SAMPLE_NOTES: SampleNote[] = [
  {
    id: "iron-deficiency",
    title: "Iron deficiency anemia — office visit",
    specialty: "Internal Medicine",
    patient: { name: "Alex Rivera", email: "alex.rivera@example.com", age: 34, sex: "F", mrn: "SYN-10042" },
    note: `CHIEF COMPLAINT: Fatigue and lightheadedness.

HISTORY: 34-year-old female presents with 6 weeks of fatigue, exertional dyspnea, and occasional dizziness. Menorrhagia noted. No GI bleeding.

ASSESSMENT: Iron deficiency anemia, likely secondary to menorrhagia.

PLAN:
- Start ferrous sulfate 325 mg PO daily with vitamin C; take on empty stomach if tolerated.
- Repeat CBC and ferritin in 4 weeks to assess response.
- Schedule follow-up appointment in 6 weeks.
- Counsel on iron-rich diet; avoid tea/coffee with supplements.
- Return sooner if worsening symptoms or melena.`,
  },
  {
    id: "type2-diabetes",
    title: "Type 2 diabetes — routine follow-up",
    specialty: "Endocrinology",
    patient: { name: "Jordan Kim", email: "jordan.kim@example.com", age: 58, sex: "M", mrn: "SYN-20891" },
    note: `SUBJECTIVE: Patient reports improved energy. Occasional fasting glucose 140–160. Adherence to metformin good.

OBJECTIVE: A1c today 7.8% (prior 8.4%). BP 132/84. Weight stable.

ASSESSMENT: Type 2 DM, improving but above target.

PLAN:
- Continue metformin 1000 mg BID.
- Start empagliflozin 10 mg daily tomorrow; counsel on hydration and genital hygiene.
- Repeat A1c and comprehensive metabolic panel in 3 months.
- Refer to diabetes educator within 2 weeks.
- Follow up in clinic in 12 weeks.
- Home BP log; bring to next visit.`,
  },
  {
    id: "post-op-knee",
    title: "Post-op knee arthroscopy — progress note",
    specialty: "Orthopedics",
    patient: { name: "Sam Okafor", email: "sam.okafor@example.com", age: 45, sex: "M", mrn: "SYN-31507" },
    note: `INTERVAL HISTORY: 10 days s/p right knee arthroscopy for meniscal repair. Pain controlled. Swelling improving.

EXAM: Mild effusion. ROM 0–95°. Incisions clean, dry, intact.

PLAN:
- Continue celecoxib 200 mg daily for 7 more days, then PRN.
- Begin formal PT 3x/week starting next Monday for 6 weeks.
- Weight-bearing as tolerated; use crutches until PT clears.
- Remove sutures in 5 days at wound check.
- MRI only if locking symptoms recur.
- Orthopedic follow-up in 4 weeks with repeat exam.`,
  },
  {
    id: "hypertension-new",
    title: "New hypertension — primary care",
    specialty: "Family Medicine",
    patient: { name: "Morgan Lee", email: "morgan.lee@example.com", age: 42, sex: "F", mrn: "SYN-42188" },
    note: `VISIT SUMMARY: New diagnosis of stage 1 hypertension on two separate readings. No end-organ symptoms.

WORKUP ORDERED: BMP, lipid panel, TSH, urinalysis today.

PLAN:
- Start lisinopril 10 mg daily; check BP at home twice daily for 2 weeks.
- Low-sodium DASH diet; target 150 minutes moderate exercise weekly.
- Recheck labs in 6 weeks.
- Return for BP medication titration visit in 4 weeks.
- Go to ED if severe headache, chest pain, or vision changes.`,
  },
  {
    id: "depression-followup",
    title: "Major depression — medication management",
    specialty: "Psychiatry",
    patient: { name: "Taylor Nguyen", email: "taylor.nguyen@example.com", age: 29, sex: "F", mrn: "SYN-53302" },
    note: `INTERVAL: 3 weeks on sertraline 50 mg. Sleep improved; mood partially improved; mild nausea first week resolved.

ASSESSMENT: MDD, partial response to SSRI.

PLAN:
- Increase sertraline to 100 mg daily starting tonight.
- Continue weekly CBT with therapist.
- PHQ-9 in 4 weeks.
- Safety plan reviewed; crisis line provided.
- Psychiatry follow-up in 6 weeks.
- PCP to monitor BMP annually (on SSRI).`,
  },
];

export function getSampleNote(id: string): SampleNote | undefined {
  return SAMPLE_NOTES.find((n) => n.id === id);
}
