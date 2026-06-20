export type TaskCategory = "medication" | "lab" | "appointment" | "lifestyle" | "other";

export interface FollowUpTask {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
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
  source: "llm" | "rules";
}

export interface SampleNote {
  id: string;
  title: string;
  specialty: string;
  lastVisit: string;
  condition: string;
  patient: {
    name: string;
    email: string;
    phone: string;
    age: number;
    sex: "F" | "M";
    mrn: string;
  };
  note: string;
}
