import type { LabResult, SampleNote } from "./types";
import { buildHistoryFromValue, parseLabNumeric } from "./lab-utils";

type RawLab = Omit<LabResult, "history">;
type RawSampleNote = Omit<SampleNote, "labs"> & { labs: RawLab[] };

function enrichLabs(labs: RawLab[]): LabResult[] {
  return labs.map((lab) => {
    const n = parseLabNumeric(lab.value);
    if (n !== null) {
      return { ...lab, history: buildHistoryFromValue(n, lab.trend) };
    }
    const fallback =
      lab.trend === "down"
        ? [12, 11.5, 11, 10.5, 10.2, 10]
        : lab.trend === "up"
          ? [8, 8.5, 9, 9.5, 10, 10.2]
          : [10, 10, 10.1, 10, 10.2, 10.2];
    return { ...lab, history: fallback };
  });
}

/** Synthetic clinical notes — fictional patients only. */
const RAW_NOTES: RawSampleNote[] = [
  {
    id: "iron-deficiency",
    title: "Iron deficiency anemia — office visit",
    specialty: "Internal Medicine",
    lastVisit: "2026-06-18",
    nextVisit: "2026-07-30",
    condition: "Iron deficiency anemia",
    conditions: ["Iron deficiency anemia", "Menorrhagia"],
    allergies: ["Penicillin"],
    attendingPhysician: "Dr. Sarah Chen, MD",
    snapshot: {
      lastVisit: "Jun 18, 2026",
      nextVisit: "Jul 30, 2026",
      hba1c: "5.4%",
      bloodPressure: "118/76",
      activeAlerts: 1,
    },
    labs: [
      { name: "Hemoglobin", value: "10.2", unit: "g/dL", reference: "12.0–16.0", status: "abnormal", trend: "down" },
      { name: "Ferritin", value: "8", unit: "ng/mL", reference: "15–150", status: "abnormal", trend: "down" },
      { name: "CBC", value: "Low", unit: "", reference: "Normal", status: "abnormal", trend: "stable" },
      { name: "HbA1c", value: "5.4", unit: "%", reference: "<5.7", status: "normal", trend: "stable" },
      { name: "Creatinine", value: "0.8", unit: "mg/dL", reference: "0.6–1.2", status: "normal", trend: "stable" },
      { name: "eGFR", value: "92", unit: "mL/min", reference: ">60", status: "normal", trend: "stable" },
    ],
    truthLayer: {
      status: "awaiting_patient_action",
      ai_summary: "Iron deficiency — CBC repeat in 4 weeks",
      priority: "medium",
      timestamp: "2026-06-18",
      urgentCount: 1,
    },
    patient: {
      name: "Alex Rivera",
      email: "alex.rivera@example.com",
      phone: "(613) 555-0142",
      age: 34,
      sex: "F",
      mrn: "SYN-10042",
      dob: "1991-09-14",
    },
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
    lastVisit: "2026-06-17",
    nextVisit: "2026-09-09",
    condition: "Type 2 diabetes mellitus",
    conditions: ["Type 2 Diabetes", "Hypertension", "Hyperlipidemia"],
    allergies: ["Sulfa Drugs"],
    attendingPhysician: "Dr. James Okonkwo, MD",
    snapshot: {
      lastVisit: "Jun 17, 2026",
      nextVisit: "Sep 9, 2026",
      hba1c: "7.8%",
      bloodPressure: "132/84",
      activeAlerts: 2,
    },
    labs: [
      { name: "HbA1c", value: "7.8", unit: "%", reference: "<7.0", status: "abnormal", trend: "down" },
      { name: "Fasting Glucose", value: "145", unit: "mg/dL", reference: "70–100", status: "caution", trend: "stable" },
      { name: "LDL Cholesterol", value: "118", unit: "mg/dL", reference: "<100", status: "caution", trend: "up" },
      { name: "HDL Cholesterol", value: "42", unit: "mg/dL", reference: ">40", status: "normal", trend: "stable" },
      { name: "Creatinine", value: "1.0", unit: "mg/dL", reference: "0.6–1.2", status: "normal", trend: "stable" },
      { name: "eGFR", value: "78", unit: "mL/min", reference: ">60", status: "normal", trend: "stable" },
    ],
    truthLayer: {
      status: "follow_up_generated",
      ai_summary: "HbA1c elevated — 7.8% above target",
      priority: "high",
      timestamp: "2026-06-17",
      actions_taken: ["Visit note parsed", "Risk flags identified"],
      urgentCount: 2,
    },
    patient: {
      name: "Jordan Kim",
      email: "jordan.kim@example.com",
      phone: "(613) 555-0287",
      age: 58,
      sex: "M",
      mrn: "SYN-20891",
      dob: "1967-11-22",
    },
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
    lastVisit: "2026-06-16",
    nextVisit: "2026-07-14",
    condition: "Post-op knee arthroscopy",
    conditions: ["Post-op knee arthroscopy", "Meniscal repair"],
    allergies: [],
    attendingPhysician: "Dr. Elena Vasquez, MD",
    snapshot: {
      lastVisit: "Jun 16, 2026",
      nextVisit: "Jul 14, 2026",
      hba1c: "5.6%",
      bloodPressure: "124/80",
      activeAlerts: 1,
    },
    labs: [
      { name: "HbA1c", value: "5.6", unit: "%", reference: "<5.7", status: "normal", trend: "stable" },
      { name: "WBC", value: "7.2", unit: "K/uL", reference: "4.5–11.0", status: "normal", trend: "stable" },
      { name: "CRP", value: "4.1", unit: "mg/L", reference: "<3.0", status: "caution", trend: "down" },
      { name: "Creatinine", value: "0.9", unit: "mg/dL", reference: "0.6–1.2", status: "normal", trend: "stable" },
      { name: "eGFR", value: "88", unit: "mL/min", reference: ">60", status: "normal", trend: "stable" },
      { name: "Glucose", value: "98", unit: "mg/dL", reference: "70–100", status: "normal", trend: "stable" },
    ],
    truthLayer: {
      status: "follow_up_generated",
      ai_summary: "Post-op recovery on track",
      priority: "medium",
      timestamp: "2026-06-16",
      actions_taken: ["Surgical follow-up plan created"],
      urgentCount: 1,
    },
    patient: {
      name: "Sam Okafor",
      email: "sam.okafor@example.com",
      phone: "(613) 555-0391",
      age: 45,
      sex: "M",
      mrn: "SYN-31507",
      dob: "1980-04-03",
    },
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
    lastVisit: "2026-06-19",
    nextVisit: "2026-07-17",
    condition: "Stage 1 hypertension",
    conditions: ["Hypertension"],
    allergies: ["Penicillin", "Sulfa Drugs"],
    attendingPhysician: "Dr. Sarah Chen, MD",
    snapshot: {
      lastVisit: "Jun 19, 2026",
      nextVisit: "Jul 17, 2026",
      hba1c: "5.5%",
      bloodPressure: "142/88",
      activeAlerts: 2,
    },
    labs: [
      { name: "HbA1c", value: "5.5", unit: "%", reference: "<5.7", status: "normal", trend: "stable" },
      { name: "LDL Cholesterol", value: "134", unit: "mg/dL", reference: "<100", status: "abnormal", trend: "up" },
      { name: "HDL Cholesterol", value: "48", unit: "mg/dL", reference: ">40", status: "normal", trend: "stable" },
      { name: "Creatinine", value: "0.7", unit: "mg/dL", reference: "0.6–1.2", status: "normal", trend: "stable" },
      { name: "eGFR", value: "95", unit: "mL/min", reference: ">60", status: "normal", trend: "stable" },
      { name: "TSH", value: "2.1", unit: "mIU/L", reference: "0.4–4.0", status: "normal", trend: "stable" },
    ],
    truthLayer: {
      status: "pending_review",
      ai_summary: "New hypertension — BP monitoring started",
      priority: "high",
      timestamp: "2026-06-19",
      urgentCount: 2,
    },
    patient: {
      name: "Morgan Lee",
      email: "morgan.lee@example.com",
      phone: "(613) 555-0518",
      age: 42,
      sex: "F",
      mrn: "SYN-42188",
      dob: "1983-12-08",
    },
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
    lastVisit: "2026-06-15",
    nextVisit: "2026-07-27",
    condition: "Major depressive disorder",
    conditions: ["Major Depressive Disorder"],
    allergies: [],
    attendingPhysician: "Dr. Priya Nair, MD",
    snapshot: {
      lastVisit: "Jun 15, 2026",
      nextVisit: "Jul 27, 2026",
      hba1c: "5.3%",
      bloodPressure: "116/74",
      activeAlerts: 0,
    },
    labs: [
      { name: "HbA1c", value: "5.3", unit: "%", reference: "<5.7", status: "normal", trend: "stable" },
      { name: "TSH", value: "1.8", unit: "mIU/L", reference: "0.4–4.0", status: "normal", trend: "stable" },
      { name: "BMP", value: "Normal", unit: "", reference: "Normal", status: "normal", trend: "stable" },
      { name: "Creatinine", value: "0.7", unit: "mg/dL", reference: "0.6–1.2", status: "normal", trend: "stable" },
      { name: "eGFR", value: "96", unit: "mL/min", reference: ">60", status: "normal", trend: "stable" },
      { name: "Glucose", value: "92", unit: "mg/dL", reference: "70–100", status: "normal", trend: "stable" },
    ],
    truthLayer: {
      status: "follow_up_completed",
      ai_summary: "MDD partial response — dose increased",
      priority: "medium",
      timestamp: "2026-06-15",
      actions_taken: ["Follow-up generated", "Clinician reviewed", "Patient email sent"],
      urgentCount: 0,
    },
    patient: {
      name: "Taylor Nguyen",
      email: "taylor.nguyen@example.com",
      phone: "(613) 555-0644",
      age: 29,
      sex: "F",
      mrn: "SYN-53302",
      dob: "1996-03-25",
    },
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

export const SAMPLE_NOTES: SampleNote[] = RAW_NOTES.map((note) => ({
  ...note,
  labs: enrichLabs(note.labs),
}));

export function getSampleNote(id: string): SampleNote | undefined {
  return SAMPLE_NOTES.find((n) => n.id === id);
}

export function getPatientInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function countUrgentTasks(sample: SampleNote, planTasks?: { priority: string }[]): number {
  if (planTasks?.length) {
    return planTasks.filter((t) => t.priority === "high").length;
  }
  return sample.truthLayer.urgentCount ?? (sample.truthLayer.priority === "high" ? 2 : sample.truthLayer.priority === "medium" ? 1 : 0);
}
