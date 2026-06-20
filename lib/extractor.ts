import type { FollowUpPlan, FollowUpTask, TaskCategory } from "./types";

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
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
  if (/cbc|a1c|bmp|lab|ferritin|phq|panel|tsh|lipid|urinalysis|mri|workup/.test(l))
    return "lab";
  if (/follow[- ]?up|return|visit|appointment|wound check|recheck|see (?:me|us)|clinic/.test(l))
    return "appointment";
  if (/start |continue |increase |decrease |mg |daily|bid|po |medication|metformin|lisinopril|sertraline|cele|empagliflozin|ferrous|supplement/.test(l))
    return "medication";
  if (/diet|exercise|pt |physical therapy|hydration|cbt|bp log|home bp|weight-bearing|crutches/.test(l))
    return "lifestyle";
  return "other";
}

function priorityFor(category: TaskCategory, days: number | null): "high" | "medium" | "low" {
  if (category === "medication" && (days === null || days <= 3)) return "high";
  if (category === "appointment" && days !== null && days <= 14) return "high";
  if (category === "lab") return "medium";
  if (category === "lifestyle") return "medium";
  return "low";
}

function cleanBullet(line: string): string {
  return line.replace(/^[-•*]\s*/, "").replace(/^\d+[.)]\s*/, "").trim();
}

function titleFromLine(line: string, category: TaskCategory): string {
  if (category === "lab") {
    const m = line.match(/repeat\s+([^.]+)|recheck\s+([^.]+)|order(?:ed)?:?\s*([^.]+)/i);
    const subject = (m?.[1] || m?.[2] || m?.[3] || line).trim();
    return `Lab / test: ${subject.replace(/\.$/, "")}`;
  }
  if (category === "appointment") return "Schedule follow-up visit";
  if (category === "medication") {
    const med = line.match(
      /(?:start|continue|increase|decrease)\s+([a-z0-9\s-]+?)(?:\s+\d|\s+daily|\s+bid|\.|$)/i
    );
    return med ? `Medication: ${med[1].trim()}` : "Medication action";
  }
  if (category === "lifestyle") return "Self-care action";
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
  const tasks: FollowUpTask[] = lines.map((line) => {
    const category = categorize(line);
    const dueInDays = extractDays(line);
    return {
      id: uid(),
      title: titleFromLine(line, category),
      description: line,
      category,
      dueInDays,
      dueDateLabel: formatDueLabel(dueInDays),
      priority: priorityFor(category, dueInDays),
    };
  });

  const checklist = buildChecklist(tasks);
  const summary = summarizePlan(tasks);

  return {
    summary,
    tasks: tasks.sort((a, b) => {
      const da = a.dueInDays ?? 9999;
      const db = b.dueInDays ?? 9999;
      return da - db;
    }),
    checklist,
    patientFriendlySummary: toPatientVoice(summary, tasks),
    extractedAt: new Date().toISOString(),
    source: "rules",
  };
}

function buildChecklist(tasks: FollowUpTask[]): string[] {
  const items: string[] = [];
  if (tasks.some((t) => t.category === "medication")) {
    items.push("Confirm new or changed medications with pharmacy");
    items.push("Set daily medication reminders on your phone");
  }
  if (tasks.some((t) => t.category === "lab")) {
    items.push("Book lab work before your next visit");
    items.push("Fast if instructed (check lab order)");
  }
  if (tasks.some((t) => t.category === "appointment")) {
    items.push("Schedule follow-up appointment before leaving clinic");
    items.push("Add appointment to calendar with reminder 1 day before");
  }
  if (tasks.some((t) => t.category === "lifestyle")) {
    items.push("Track symptoms or home readings as directed");
  }
  items.push("Know warning signs — go to ED if severe symptoms occur");
  return items;
}

function summarizePlan(tasks: FollowUpTask[]): string {
  const meds = tasks.filter((t) => t.category === "medication").length;
  const labs = tasks.filter((t) => t.category === "lab").length;
  const appts = tasks.filter((t) => t.category === "appointment").length;
  const parts: string[] = [];
  if (meds) parts.push(`${meds} medication action${meds > 1 ? "s" : ""}`);
  if (labs) parts.push(`${labs} lab/test reminder${labs > 1 ? "s" : ""}`);
  if (appts) parts.push(`${appts} follow-up visit${appts > 1 ? "s" : ""}`);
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

const SYSTEM_PROMPT = `You extract structured follow-up actions from clinical visit notes.
Return ONLY valid JSON matching this schema:
{
  "summary": "one sentence",
  "patientFriendlySummary": "warm plain-language paragraph for the patient",
  "tasks": [
    {
      "title": "short label",
      "description": "original instruction",
      "category": "medication|lab|appointment|lifestyle|other",
      "dueInDays": number or null,
      "dueDateLabel": "human readable timing",
      "priority": "high|medium|low"
    }
  ],
  "checklist": ["actionable patient checklist strings"]
}
Use fictional-safe language. Infer timing from phrases like "in 4 weeks", "tomorrow", "starting next Monday".`;

export async function extractFollowUpPlan(note: string): Promise<FollowUpPlan> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return extractFollowUpPlanRules(note);
  }

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: note },
        ],
      }),
    });

    if (!res.ok) throw new Error(`OpenAI ${res.status}`);

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("Empty LLM response");

    const parsed = JSON.parse(content) as Omit<FollowUpPlan, "extractedAt" | "source"> & {
      tasks?: Omit<FollowUpTask, "id">[];
    };

    return {
      summary: parsed.summary,
      patientFriendlySummary: parsed.patientFriendlySummary,
      checklist: parsed.checklist ?? [],
      tasks: (parsed.tasks ?? []).map((t) => ({ ...t, id: uid() })),
      extractedAt: new Date().toISOString(),
      source: "llm",
    };
  } catch {
    return extractFollowUpPlanRules(note);
  }
}
