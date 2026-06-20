import type { FollowUpPlan, FollowUpTask, SampleNote, TaskCategory } from "./types";
import { generatePreventiveCareTasks, preventiveHistoryRequired } from "./preventive-care";

const LEGACY_CATEGORY_MAP: Record<string, TaskCategory> = {
  lab: "lab",
  medication: "medication",
  appointment: "preventive",
  lifestyle: "preventive",
  other: "preventive",
};

function normalizeTask(task: FollowUpTask): FollowUpTask {
  const raw = task.category as string;
  const category = LEGACY_CATEGORY_MAP[raw] ?? task.category;

  if (category === "preventive") {
    let preventiveSubsection = task.preventiveSubsection;
    if (!preventiveSubsection) {
      if (raw === "appointment" || /follow[- ]?up|visit|appointment|screen|wellness|recheck/i.test(task.description)) {
        preventiveSubsection = "screening";
      } else if (/vaccin|immuniz|flu|tdap|covid|hpv|shingles|pneumococcal/i.test(task.description)) {
        preventiveSubsection = "vaccination";
      } else {
        preventiveSubsection = "counseling";
      }
    }
    return { ...task, category: "preventive", preventiveSubsection };
  }

  return { ...task, category };
}

function dedupeTasks(tasks: FollowUpTask[]): FollowUpTask[] {
  const seen = new Set<string>();
  return tasks.filter((t) => {
    const key = `${t.category}:${t.title.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function sortTasks(tasks: FollowUpTask[]): FollowUpTask[] {
  const categoryOrder: TaskCategory[] = ["lab", "medication", "preventive"];
  const subsectionOrder = { screening: 0, vaccination: 1, counseling: 2 };

  return [...tasks].sort((a, b) => {
    const ca = categoryOrder.indexOf(a.category);
    const cb = categoryOrder.indexOf(b.category);
    if (ca !== cb) return ca - cb;
    if (a.category === "preventive" && b.category === "preventive") {
      const sa = subsectionOrder[a.preventiveSubsection ?? "screening"];
      const sb = subsectionOrder[b.preventiveSubsection ?? "screening"];
      if (sa !== sb) return sa - sb;
    }
    const da = a.dueInDays ?? 9999;
    const db = b.dueInDays ?? 9999;
    return da - db;
  });
}

export function enrichFollowUpPlan(
  plan: FollowUpPlan,
  sample: SampleNote,
  noteText = ""
): FollowUpPlan {
  const normalized = plan.tasks.map(normalizeTask);
  const preventive =
    preventiveHistoryRequired(sample) ? [] : generatePreventiveCareTasks(sample, noteText);

  const tasks = sortTasks(dedupeTasks([...normalized, ...preventive]));

  const labs = tasks.filter((t) => t.category === "lab").length;
  const meds = tasks.filter((t) => t.category === "medication").length;
  const prev = tasks.filter((t) => t.category === "preventive").length;

  const parts: string[] = [];
  if (labs) parts.push(`${labs} lab recommendation${labs > 1 ? "s" : ""}`);
  if (meds) parts.push(`${meds} medication action${meds > 1 ? "s" : ""}`);
  if (prev) parts.push(`${prev} preventive care item${prev > 1 ? "s" : ""}`);

  const summary = parts.length
    ? `Follow-up plan includes ${parts.join(", ")}.`
    : plan.summary;

  return {
    ...plan,
    summary,
    tasks,
    checklist: [],
    patientFriendlySummary: plan.patientFriendlySummary || summary,
  };
}

export function needsPreventiveHistoryMessage(sample: SampleNote): boolean {
  return preventiveHistoryRequired(sample);
}
