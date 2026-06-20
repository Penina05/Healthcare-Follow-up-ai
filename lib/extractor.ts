import type { FollowUpPlan, FollowUpTask, TaskCategory, PreventiveSubsection } from "./types";

function stableTaskId(line: string, index: number): string {
  let hash = 0;
  const key = `${index}:${line.trim().toLowerCase()}`;
  for (let i = 0; i < key.length; i++) {
    hash = (hash << 5) - hash + key.charCodeAt(i);
    hash |= 0;
  }
  return `task-${Math.abs(hash).toString(36)}`;
}

function daysFromMatch(match: RegExpExecArray, unit: "day" | "week" | "month"): number | null {
  const n = Number(match[1] || match[2] || match[3]);
  if (!Number.isFinite(n)) return null;
  if (unit === "day") return n;
  if (unit === "week") return n * 7;
  return n * 30;
}

function extractDays(text: string): number | null {
  const lower = text.toLowerCase();
  if (/\btomorrow\b|\btonight\b|\bstarting tonight\b/.test(lower)) return 1;
  if (/\bstarting next monday\b/.test(lower)) return 7;

  const week = /(\d+)\s*(?:weeks?|wks?)|in\s+(\d+)\s+weeks?|within\s+(\d+)\s+weeks?/i.exec(
    text
  );
  if (week) return daysFromMatch(week, "week");

  const day = /(\d+)\s*(?:days?)|in\s+(\d+)\s+days?|within\s+(\d+)\s+days?/i.exec(text);
  if (day) return daysFromMatch(day, "day");

  const month = /(\d+)\s*(?:months?)|in\s+(\d+)\s+months?/i.exec(text);
  if (month) return daysFromMatch(month, "month");

  return null;
}

function formatDueLabel(days: number | null): string {
  if (days === null) return "Timing not specified";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 7) return `In ${days} days`;
  if (days % 7 === 0) return `In ${days / 7} week${days / 7 === 1 ? "" : "s"}`;
  if (days % 30 === 0) return `In ${days / 30} month${days / 30 === 1 ? "" : "s"}`;
  return `In ~${days} days`;
}

function categorize(line: string): TaskCategory {
  const l = line.toLowerCase();
  if (/cbc|a1c|hba1c|bmp|lab|ferritin|phq|panel|tsh|lipid|urinalysis|mri|workup|creatinine|egfr|glucose/.test(l))
    return "lab";
  if (/start |continue |increase |decrease |discontinue |mg |daily|bid|po |medication|metformin|lisinopril|sertraline|cele|empagliflozin|ferrous|supplement|statin|insulin/.test(l))
    return "medication";
  return "preventive";
}

function preventiveSubsection(line: string): PreventiveSubsection {
  const l = line.toLowerCase();
  if (/vaccin|immuniz|flu shot|tdap|covid|hpv|shingles|pneumococcal|booster/.test(l))
    return "vaccination";
  if (/follow[- ]?up|return|visit|appointment|wound check|recheck|see (?:me|us)|clinic|screen|wellness|phq|assessment/.test(l))
    return "screening";
  return "counseling";
}

function priorityFor(category: TaskCategory, days: number | null, line: string): "high" | "medium" | "low" {
  if (category === "medication" && (days === null || days <= 3)) return "high";
  if (category === "lab" && days !== null && days <= 28) return "high";
  if (category === "lab") return "medium";
  if (category === "preventive" && /urgent|soon|worsening|safety|ed if|emergency/.test(line.toLowerCase()))
    return "high";
  if (category === "preventive" && preventiveSubsection(line) === "screening") return "medium";
  return "low";
}

function cleanBullet(line: string): string {
  return line.replace(/^[-•*]\s*/, "").replace(/^\d+[.)]\s*/, "").trim();
}

function titleFromLine(line: string, category: TaskCategory): string {
  if (category === "lab") {
    const m = line.match(/repeat\s+([^.]+)|recheck\s+([^.]+)|order(?:ed)?:?\s*([^.]+)/i);
    const subject = (m?.[1] || m?.[2] || m?.[3] || line).trim();
    return `Repeat ${subject.replace(/\.$/, "")}`;
  }
  if (category === "medication") {
    const med = line.match(
      /(?:start|continue|increase|decrease|discontinue)\s+([a-z0-9\s-]+?)(?:\s+\d|\s+daily|\s+bid|\.|$)/i
    );
    return med ? `${med[0].trim()}` : "Medication action";
  }
  if (/follow[- ]?up|appointment|return|recheck|visit/.test(line.toLowerCase()))
    return "Schedule follow-up visit";
  if (/counsel|diet|exercise|lifestyle|cbt|smoking|weight/.test(line.toLowerCase()))
    return "Preventive counseling";
  return line.length > 60 ? `${line.slice(0, 57)}…` : line;
}

function extractPlanLines(note: string): string[] {
  const planIdx = note.search(/\bPLAN\s*:/i);
  const section = planIdx >= 0 ? note.slice(planIdx) : note;
  return section
    .split(/\n/)
    .map(cleanBullet)
    .filter((line) => line.length > 8 && !/^plan\s*:?\s*$/i.test(line));
}

export function extractFollowUpPlanRules(note: string): FollowUpPlan {
  const lines = extractPlanLines(note);
  const tasks: FollowUpTask[] = lines.map((line, index) => {
    const category = categorize(line);
    const dueInDays = extractDays(line);
    const task: FollowUpTask = {
      id: stableTaskId(line, index),
      title: titleFromLine(line, category),
      description: line,
      category,
      dueInDays,
      dueDateLabel: formatDueLabel(dueInDays),
      priority: priorityFor(category, dueInDays, line),
    };
    if (category === "preventive") {
      task.preventiveSubsection = preventiveSubsection(line);
    }
    return task;
  });

  const summary = summarizePlan(tasks);

  return {
    summary,
    tasks: tasks.sort((a, b) => {
      const da = a.dueInDays ?? 9999;
      const db = b.dueInDays ?? 9999;
      return da - db;
    }),
    checklist: [],
    patientFriendlySummary: toPatientVoice(summary, tasks),
    extractedAt: "1970-01-01T00:00:00.000Z",
    source: "rules",
  };
}

function summarizePlan(tasks: FollowUpTask[]): string {
  const labs = tasks.filter((t) => t.category === "lab").length;
  const meds = tasks.filter((t) => t.category === "medication").length;
  const prev = tasks.filter((t) => t.category === "preventive").length;
  const parts: string[] = [];
  if (labs) parts.push(`${labs} lab recommendation${labs > 1 ? "s" : ""}`);
  if (meds) parts.push(`${meds} medication action${meds > 1 ? "s" : ""}`);
  if (prev) parts.push(`${prev} preventive care item${prev > 1 ? "s" : ""}`);
  return parts.length
    ? `Extracted ${parts.join(", ")} from visit note.`
    : "No actionable follow-up items detected.";
}

function toPatientVoice(summary: string, tasks: FollowUpTask[]): string {
  const soon = tasks.filter((t) => t.dueInDays !== null && t.dueInDays <= 7);
  const intro =
    soon.length > 0
      ? `Your care team asked you to take ${soon.length} step${soon.length > 1 ? "s" : ""} soon. `
      : "Here is your personalized follow-up plan from today's visit. ";
  return intro + summary.replace("Extracted", "We found");
}

export async function extractFollowUpPlan(note: string): Promise<FollowUpPlan> {
  const { extractFollowUpPlanWithGemini } = await import("./gemini");
  return extractFollowUpPlanWithGemini(note);
}
