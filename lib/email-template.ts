import type { FollowUpPlan } from "./types";

export interface PatientEmailInput {
  patientName: string;
  patientEmail: string;
  visitTitle: string;
  visitDate?: string;
  resultsSummary: string;
  plan: FollowUpPlan;
  clinicName?: string;
}

function categoryLabel(category: string): string {
  if (category === "lab") return "Labs";
  if (category === "medication") return "Medication";
  return "Preventive Care";
}

function appendTasksByCategory(
  lines: string[],
  plan: FollowUpPlan,
  scheduleBase: Date
): void {
  const categories = ["lab", "medication", "preventive"] as const;
  for (const cat of categories) {
    const tasks = plan.tasks.filter((t) => t.category === cat);
    if (!tasks.length) continue;
    lines.push("", categoryLabel(cat).toUpperCase());
    for (const task of tasks) {
      lines.push(
        `• ${task.title} [${task.priority.toUpperCase()}] — ${task.dueDateLabel}`,
        `  ${task.description}`
      );
    }
  }
}
function formatCalendarDate(daysFromNow: number | null, base = new Date()): string {
  if (daysFromNow === null) return "Date TBD — contact clinic";
  const d = new Date(base);
  d.setDate(d.getDate() + daysFromNow);
  return d.toLocaleDateString("en-CA", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Pull assessment / objective lines from a visit note for the results section. */
export function extractVisitResults(note: string): string {
  const lines = note.split(/\n/).map((l) => l.trim()).filter(Boolean);
  const picked: string[] = [];

  for (const line of lines) {
    if (
      /^(ASSESSMENT|OBJECTIVE|EXAM|INTERVAL|VISIT SUMMARY|WORKUP ORDERED)\s*:/i.test(line) ||
      /^(ASSESSMENT|OBJECTIVE|EXAM)\s*:/i.test(line)
    ) {
      picked.push(line.replace(/^[A-Z\s]+:\s*/i, "").trim() || line);
    } else if (/A1c|BP |diagnosis|improving|stable|partial response/i.test(line) && picked.length < 4) {
      picked.push(line);
    }
  }

  if (picked.length === 0) {
    const planIdx = note.search(/\bPLAN\s*:/i);
    const beforePlan = planIdx > 0 ? note.slice(0, planIdx) : note;
    const snippet = beforePlan.replace(/\s+/g, " ").trim();
    return snippet.length > 280 ? `${snippet.slice(0, 277)}…` : snippet;
  }

  return picked.slice(0, 3).join(" ");
}

export function buildPatientEmailSubject(input: PatientEmailInput): string {
  return `Your visit summary & follow-up plan — ${input.visitTitle}`;
}

export function buildPatientEmailText(input: PatientEmailInput): string {
  const clinic = input.clinicName ?? "FollowUp Clinic (Demo)";
  const visitDate = input.visitDate ?? new Date().toLocaleDateString("en-CA");
  const scheduleBase = input.visitDate
    ? new Date(`${input.visitDate}T12:00:00`)
    : new Date();
  const lines: string[] = [
    `Hi ${input.patientName},`,
    "",
    `Thank you for your visit on ${visitDate}. Here is a summary of your results and your personalized follow-up plan.`,
    "",
    "VISIT RESULTS",
    input.resultsSummary,
    "",
    input.plan.patientFriendlySummary,
    "",
    "YOUR FOLLOW-UP PLAN",
  ];

  appendTasksByCategory(lines, input.plan, scheduleBase);

  lines.push(
    "",
    "Questions? Reply to this email or call the clinic.",
    "",
    clinic,
    "This message was generated from your visit note for demo purposes only. Fictional patient data."
  );

  return lines.join("\n");
}

export function buildEmailDraft(input: PatientEmailInput): { subject: string; body: string } {
  return {
    subject: buildPatientEmailSubject(input),
    body: buildPatientEmailText(input),
  };
}

/** Simple HTML wrapper for physician-edited plain-text email body. */
export function plainTextToHtml(text: string, subject: string): string {
  const body = escapeHtml(text)
    .split("\n")
    .map((line) => (line.trim() === "" ? "<br/>" : `<p style="margin:0 0 10px;line-height:1.6;">${line}</p>`))
    .join("\n");

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/></head>
<body style="margin:0;padding:24px;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#1a2b42;background:#f4f7fb;">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;padding:28px 32px;box-shadow:0 4px 24px rgba(15,41,66,0.08);">
      <tr><td>
        <div style="font-size:13px;color:#4169e1;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">CLINICA</div>
        <h1 style="margin:0 0 20px;font-size:20px;color:#4169e1;">${escapeHtml(subject)}</h1>
        ${body}
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

export function buildPatientEmailHtml(input: PatientEmailInput): string {
  const clinic = input.clinicName ?? "FollowUp Clinic (Demo)";
  const visitDate = input.visitDate ?? new Date().toLocaleDateString("en-CA");
  const scheduleBase = input.visitDate
    ? new Date(`${input.visitDate}T12:00:00`)
    : new Date();
  const categories = ["lab", "medication", "preventive"] as const;
  const taskSections = categories
    .map((cat) => {
      const tasks = input.plan.tasks.filter((t) => t.category === cat);
      if (!tasks.length) return "";
      const rows = tasks
        .map(
          (task) => `
      <tr>
        <td style="padding:12px;border-bottom:1px solid #e8edf5;">
          <strong style="color:#0f2942;">${escapeHtml(task.title)}</strong>
          <span style="margin-left:8px;font-size:11px;font-weight:700;color:#64748b;">[${escapeHtml(task.priority.toUpperCase())}]</span><br/>
          <span style="color:#5a6b85;font-size:14px;">${escapeHtml(task.description)}</span>
        </td>
        <td style="padding:12px;border-bottom:1px solid #e8edf5;white-space:nowrap;color:#1a7f72;font-weight:600;">
          ${escapeHtml(task.dueDateLabel)}<br/>
          <span style="font-size:13px;font-weight:400;color:#5a6b85;">${escapeHtml(formatCalendarDate(task.dueInDays, scheduleBase))}</span>
        </td>
      </tr>`
        )
        .join("");
      return `
            <h2 style="margin:24px 0 12px;font-size:16px;color:#0f2942;">${escapeHtml(categoryLabel(cat))}</h2>
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e8edf5;border-radius:8px;overflow:hidden;margin-bottom:8px;">
              ${rows}
            </table>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/></head>
<body style="margin:0;padding:0;background:#f4f7fb;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#1a2b42;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fb;padding:24px 12px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(15,41,66,0.08);">
        <tr>
          <td style="background:linear-gradient(135deg,#1a7f72,#2bbbad);padding:28px 32px;color:#ffffff;">
            <div style="font-size:13px;opacity:0.9;letter-spacing:0.06em;text-transform:uppercase;">CLINICA</div>
            <h1 style="margin:8px 0 0;font-size:22px;font-weight:700;">Your visit summary & follow-up plan</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;">
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">Hi <strong>${escapeHtml(input.patientName)}</strong>,</p>
            <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#3d4f68;">
              Thank you for your visit on <strong>${escapeHtml(visitDate)}</strong>
              (${escapeHtml(input.visitTitle)}). Below are your results and upcoming follow-up steps.
            </p>

            <div style="background:#eef8f6;border-left:4px solid #1a7f72;padding:14px 16px;border-radius:8px;margin-bottom:20px;">
              <div style="font-size:12px;font-weight:700;color:#1a7f72;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Visit results</div>
              <div style="font-size:15px;line-height:1.55;">${escapeHtml(input.resultsSummary)}</div>
            </div>

            <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">${escapeHtml(input.plan.patientFriendlySummary)}</p>

            ${taskSections}

            <p style="margin:0;font-size:14px;color:#5a6b85;line-height:1.6;">
              Questions? Reply to this email or contact ${escapeHtml(clinic)}.
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 32px;background:#f8fafc;font-size:12px;color:#8a97ab;line-height:1.5;">
            Demo only — fictional patient data. Generated by CLINICA.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
