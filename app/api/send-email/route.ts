import { NextResponse } from "next/server";
import { extractVisitResults } from "@/lib/email-template";
import { sendPatientEmail } from "@/lib/mailer";
import type { FollowUpPlan } from "@/lib/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      patientName?: string;
      patientEmail?: string;
      visitTitle?: string;
      note?: string;
      plan?: FollowUpPlan;
      subject?: string;
      text?: string;
      html?: string;
    };

    const patientName = body.patientName?.trim();
    const patientEmail = body.patientEmail?.trim();
    const visitTitle = body.visitTitle?.trim() || "Your recent visit";
    const note = body.note?.trim() || "";
    const plan = body.plan;

    if (!patientName) {
      return NextResponse.json({ error: "Patient name is required." }, { status: 400 });
    }
    if (!patientEmail || !EMAIL_RE.test(patientEmail)) {
      return NextResponse.json({ error: "A valid patient email is required." }, { status: 400 });
    }
    if (!plan?.tasks?.length) {
      return NextResponse.json(
        { error: "Generate a follow-up plan before sending email." },
        { status: 400 }
      );
    }

    const result = await sendPatientEmail({
      patientName,
      patientEmail,
      visitTitle,
      resultsSummary: extractVisitResults(note),
      plan,
      clinicName: process.env.CLINIC_NAME || "FollowUp Clinic (Demo)",
      subject: body.subject?.trim(),
      text: body.text?.trim(),
      html: body.html?.trim(),
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send email.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
