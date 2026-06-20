import type { FollowUpPlan, FollowUpTask } from "./types";
import { extractFollowUpPlanRules } from "./extractor";

const SYSTEM_PROMPT = `You extract structured follow-up actions from clinical visit notes for primary care.
Return ONLY valid JSON matching this schema:
{
  "summary": "one sentence",
  "patientFriendlySummary": "warm plain-language paragraph for the patient",
  "tasks": [
    {
      "title": "short label",
      "description": "original instruction",
      "category": "lab|medication|preventive",
      "preventiveSubsection": "screening|vaccination|counseling (required when category is preventive)",
      "dueInDays": number or null,
      "dueDateLabel": "human readable timing or Due/Overdue/Recommended Soon",
      "priority": "high|medium|low"
    }
  ],
  "checklist": []
}
Rules:
- Use ONLY three categories: lab, medication, preventive.
- Lab tasks: repeat testing, monitoring labs (reference CDA-AMC minimum retesting intervals when possible).
- Medication tasks: start, continue, adjust, discontinue, or monitor medications.
- Preventive tasks must use preventiveSubsection: screening (checkups/screenings), vaccination, or counseling.
- Priority is independent from category. Assign high/medium/low based on clinical urgency.
- Do NOT use categories named routine, note, checklist, appointment, lifestyle, or other.
Use fictional-safe language. Infer timing from phrases like "in 4 weeks", "tomorrow", "starting next Monday".`;

function stableTaskId(title: string, index: number): string {
  let hash = 0;
  const key = `${index}:${title.trim().toLowerCase()}`;
  for (let i = 0; i < key.length; i++) {
    hash = (hash << 5) - hash + key.charCodeAt(i);
    hash |= 0;
  }
  return `task-${Math.abs(hash).toString(36)}`;
}

const GEMINI_MODELS = ["gemini-2.5-pro", "gemini-2.0-flash", "gemini-1.5-pro"] as const;

export async function extractFollowUpPlanWithGemini(note: string): Promise<FollowUpPlan> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return extractFollowUpPlanRules(note);
  }

  const prompt = `${SYSTEM_PROMPT}\n\nVisit note:\n${note}`;

  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) continue;

      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) continue;

      const parsed = JSON.parse(text) as Omit<FollowUpPlan, "extractedAt" | "source"> & {
        tasks?: Omit<FollowUpTask, "id">[];
      };

      if (!parsed.tasks?.length) continue;

      return {
        summary: parsed.summary,
        patientFriendlySummary: parsed.patientFriendlySummary,
        checklist: [],
        tasks: parsed.tasks.map((t, i) => ({ ...t, id: stableTaskId(t.title, i) })),
        extractedAt: new Date().toISOString(),
        source: "gemini",
      };
    } catch {
      continue;
    }
  }

  return extractFollowUpPlanRules(note);
}
