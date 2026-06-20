import nodemailer from "nodemailer";
import type { PatientEmailInput } from "./email-template";
import {
  buildPatientEmailHtml,
  buildPatientEmailSubject,
  buildPatientEmailText,
} from "./email-template";

export interface SendEmailResult {
  sent: boolean;
  mode: "smtp" | "ethereal" | "none";
  previewUrl?: string;
  message: string;
}

async function createSmtpTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass },
  });
}

export interface SendEmailPayload extends PatientEmailInput {
  subject?: string;
  text?: string;
  html?: string;
}

export async function sendPatientEmail(input: SendEmailPayload): Promise<SendEmailResult> {
  const from = process.env.EMAIL_FROM || "FollowUp AI <followup@demo.local>";
  const subject = input.subject ?? buildPatientEmailSubject(input);
  const text = input.text ?? buildPatientEmailText(input);
  const html = input.html ?? buildPatientEmailHtml(input);

  const smtp = await createSmtpTransport();
  if (smtp) {
    await smtp.sendMail({
      from,
      to: input.patientEmail,
      subject,
      text,
      html,
    });
    return {
      sent: true,
      mode: "smtp",
      message: `Email sent to ${input.patientEmail} via SMTP.`,
    };
  }

  // Demo fallback: Ethereal creates a real test inbox with a preview link (no SMTP setup needed)
  const testAccount = await nodemailer.createTestAccount();
  const testTransport = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: { user: testAccount.user, pass: testAccount.pass },
  });

  const info = await testTransport.sendMail({
    from: `"FollowUp AI Demo" <${testAccount.user}>`,
    to: input.patientEmail,
    subject,
    text,
    html,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
  return {
    sent: true,
    mode: "ethereal",
    previewUrl,
    message: previewUrl
      ? `Demo email created. Open the preview link to see what the patient would receive.`
      : `Demo email queued for ${input.patientEmail}.`,
  };
}
