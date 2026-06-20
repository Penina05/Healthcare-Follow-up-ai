export type TaskCategory = "lab" | "medication" | "preventive";

export type PreventiveSubsection = "screening" | "vaccination" | "counseling";

export interface FollowUpTask {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  /** Required when category is preventive */
  preventiveSubsection?: PreventiveSubsection;
  dueInDays: number | null;
  dueDateLabel: string;
  priority: "high" | "medium" | "low";
}

export interface FollowUpPlan {
  summary: string;
  tasks: FollowUpTask[];
  checklist: string[];
  patientFriendlySummary: string;
  extractedAt: string;
  source: "llm" | "rules" | "gemini";
}

export type TruthStatus =
  | "pending_review"
  | "follow_up_generated"
  | "follow_up_completed"
  | "awaiting_patient_action";

export type TruthPriority = "high" | "medium" | "low";

export interface PatientTruthLayer {
  status: TruthStatus;
  ai_summary: string;
  priority: TruthPriority;
  actions_taken: string[];
  timestamp: string;
  patient_mrn: string;
  patient_name: string;
}

export type LabStatus = "normal" | "caution" | "abnormal";
export type LabTrend = "up" | "down" | "stable";

export interface LabResult {
  name: string;
  value: string;
  unit: string;
  reference: string;
  status: LabStatus;
  trend: LabTrend;
  /** Historical numeric values (oldest → newest); drives sparkline charts */
  history: number[];
}

export interface ClinicalSnapshotData {
  lastVisit: string;
  nextVisit: string;
  hba1c: string;
  bloodPressure: string;
  activeAlerts: number;
}

export interface SampleNote {
  id: string;
  title: string;
  specialty: string;
  lastVisit: string;
  nextVisit: string;
  condition: string;
  conditions: string[];
  allergies: string[];
  attendingPhysician: string;
  snapshot: ClinicalSnapshotData;
  labs: LabResult[];
  truthLayer: Omit<PatientTruthLayer, "patient_mrn" | "patient_name" | "actions_taken"> & {
    actions_taken?: string[];
    urgentCount?: number;
  };
  patient: {
    name: string;
    email: string;
    phone: string;
    age: number;
    sex: "F" | "M";
    mrn: string;
    dob: string;
  };
  note: string;
}

export type ClinicalTab = "notes" | "followup" | "labs" | "email";
