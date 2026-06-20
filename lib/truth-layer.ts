import type { FollowUpPlan, PatientTruthLayer, SampleNote, TruthPriority } from "./types";

export function highestPlanPriority(plan: FollowUpPlan | null): TruthPriority {
  if (!plan?.tasks.length) return "low";
  if (plan.tasks.some((t) => t.priority === "high")) return "high";
  if (plan.tasks.some((t) => t.priority === "medium")) return "medium";
  return "low";
}

export function buildTruthLayer(
  sample: SampleNote,
  options?: {
    plan?: FollowUpPlan | null;
    extraActions?: string[];
    emailSent?: boolean;
  }
): PatientTruthLayer {
  const plan = options?.plan ?? null;
  const actions = new Set<string>([
    ...(sample.truthLayer.actions_taken ?? []),
    "Patient record loaded",
  ]);

  if (plan?.tasks.length) {
    actions.add("Follow-up generated");
    actions.add("Clinician reviewed");
  }
  for (const action of options?.extraActions ?? []) {
    actions.add(action);
  }
  if (options?.emailSent) {
    actions.add("Patient email sent");
  }

  let status = sample.truthLayer.status;
  if (options?.emailSent) {
    status = "follow_up_completed";
  } else if (plan?.tasks.length) {
    status = "follow_up_generated";
  }

  const priority = plan ? highestPlanPriority(plan) : sample.truthLayer.priority;

  return {
    status,
    ai_summary: sample.truthLayer.ai_summary,
    priority,
    actions_taken: Array.from(actions),
    timestamp: new Date().toISOString().slice(0, 10),
    patient_mrn: sample.patient.mrn,
    patient_name: sample.patient.name,
  };
}

export function formatTruthLayerJson(truth: PatientTruthLayer): string {
  return JSON.stringify(
    {
      status: truth.status,
      ai_summary: truth.ai_summary,
      priority: truth.priority,
      actions_taken: truth.actions_taken,
      timestamp: truth.timestamp,
      patient_mrn: truth.patient_mrn,
      patient_name: truth.patient_name,
    },
    null,
    2
  );
}

export function formatStatusLabel(status: PatientTruthLayer["status"]): string {
  return status.replace(/_/g, " ");
}
