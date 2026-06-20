"use client";

import { useMemo, useState } from "react";
import { SAMPLE_NOTES } from "@/lib/sample-notes";
import { buildPatientEmailHtml, extractVisitResults } from "@/lib/email-template";
import type { FollowUpPlan, SampleNote } from "@/lib/types";

const CATEGORY_PILL: Record<string, string> = {
  medication: "pill-med",
  lab: "pill-lab",
  appointment: "pill-appt",
  lifestyle: "pill-life",
  other: "pill-other",
};

export default function HomePage() {
  const [note, setNote] = useState(SAMPLE_NOTES[0].note);
  const [activeSample, setActiveSample] = useState<SampleNote>(SAMPLE_NOTES[0]);
  const [plan, setPlan] = useState<FollowUpPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [patientEmail, setPatientEmail] = useState(SAMPLE_NOTES[0].patient.email);
  const [emailSending, setEmailSending] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    message: string;
    previewUrl?: string;
  } | null>(null);
  const [showEmailPreview, setShowEmailPreview] = useState(false);

  const wordCount = useMemo(() => note.trim().split(/\s+/).filter(Boolean).length, [note]);

  const emailPreviewHtml = useMemo(() => {
    if (!plan) return "";
    return buildPatientEmailHtml({
      patientName: activeSample.patient.name,
      patientEmail,
      visitTitle: activeSample.title,
      resultsSummary: extractVisitResults(note),
      plan,
    });
  }, [plan, activeSample, patientEmail, note]);

  async function extractPlan() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Extraction failed");
      setPlan(data as FollowUpPlan);
      setEmailStatus(null);
      setShowEmailPreview(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setPlan(null);
    } finally {
      setLoading(false);
    }
  }

  function loadSample(sample: SampleNote) {
    setActiveSample(sample);
    setNote(sample.note);
    setPatientEmail(sample.patient.email);
    setPlan(null);
    setError(null);
    setEmailStatus(null);
    setShowEmailPreview(false);
  }

  async function sendPatientEmail() {
    if (!plan) return;
    setEmailSending(true);
    setEmailStatus(null);
    setError(null);
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: activeSample.patient.name,
          patientEmail,
          visitTitle: activeSample.title,
          note,
          plan,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send email");
      setEmailStatus({ message: data.message, previewUrl: data.previewUrl });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send email");
    } finally {
      setEmailSending(false);
    }
  }

  return (
    <main className="page">
      <header className="hero">
        <span className="hero-badge">AI in Healthcare Co-Design · Demo</span>
        <h1>FollowUp AI</h1>
        <p>
          Turn visit notes into patient-ready tasks, lab reminders, and follow-up schedules.
          Built with synthetic patients only — no real PHI.
        </p>
      </header>

      <div className="grid">
        <section className="panel">
          <h2>Visit note input</h2>
          <div className="patient-chip">
            <span className="chip">{activeSample.patient.name}</span>
            <span className="chip">
              {activeSample.patient.age}y {activeSample.patient.sex}
            </span>
            <span className="chip">MRN {activeSample.patient.mrn}</span>
            <span className="chip">{activeSample.patient.email}</span>
            <span className="chip">{activeSample.specialty}</span>
          </div>
          <textarea
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setPlan(null);
            }}
            aria-label="Clinical visit note"
            placeholder="Paste a synthetic visit note PLAN section..."
          />
          <div className="toolbar">
            <button className="btn-primary" onClick={extractPlan} disabled={loading || note.trim().length < 20}>
              {loading ? "Extracting…" : "Generate follow-up plan"}
            </button>
            <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>{wordCount} words</span>
          </div>
          {error && <p style={{ color: "var(--danger)", marginTop: "0.75rem" }}>{error}</p>}
        </section>

        <aside className="panel">
          <h2>Sample synthetic notes</h2>
          <div className="sample-list">
            {SAMPLE_NOTES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className="sample-card"
                onClick={() => loadSample(sample)}
                aria-pressed={activeSample.id === sample.id}
                style={{
                  borderColor: activeSample.id === sample.id ? "rgba(61,214,198,0.6)" : undefined,
                }}
              >
                <strong>{sample.title}</strong>
                <span>{sample.specialty} · {sample.patient.name}</span>
              </button>
            ))}
          </div>
        </aside>
      </div>

      <section className="panel" style={{ marginTop: "1rem" }}>
        <h2>Patient action plan</h2>
        {!plan ? (
          <div className="empty-state">
            Load a sample note or paste your own synthetic PLAN section, then click{" "}
            <strong>Generate follow-up plan</strong> to see reminders and checklist items.
          </div>
        ) : (
          <>
            <div className="meta-row">
              <span>
                Engine: {plan.source === "llm" ? "LLM (OpenAI)" : "Rule-based demo extractor"}
              </span>
              <span>{new Date(plan.extractedAt).toLocaleString()}</span>
            </div>
            <div className="summary-box">{plan.patientFriendlySummary}</div>

            <div className="task-list">
              {plan.tasks.map((task) => (
                <article key={task.id} className="task">
                  <div className="task-head">
                    <div className="task-title">{task.title}</div>
                    <span className={`pill ${CATEGORY_PILL[task.category] || "pill-other"}`}>
                      {task.category}
                    </span>
                  </div>
                  <div className="task-desc">{task.description}</div>
                  <div style={{ marginTop: "0.45rem", fontSize: "0.85rem", color: "var(--accent)" }}>
                    ⏰ {task.dueDateLabel} · priority {task.priority}
                  </div>
                </article>
              ))}
            </div>

            <h3 style={{ margin: "0 0 0.5rem", fontSize: "0.95rem" }}>Follow-up checklist</h3>
            <ul className="checklist">
              {plan.checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <div className="email-section">
              <h3>Send automated patient email</h3>
              <p className="email-hint">
                Email includes visit results, follow-up dates, and checklist. Use a fictional
                address for demos, or your own email to test delivery.
              </p>
              <label className="email-label" htmlFor="patient-email">
                Patient email
              </label>
              <input
                id="patient-email"
                type="email"
                className="email-input"
                value={patientEmail}
                onChange={(e) => setPatientEmail(e.target.value)}
                placeholder="patient@example.com"
              />
              <div className="toolbar" style={{ marginTop: "0.75rem" }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={sendPatientEmail}
                  disabled={emailSending || !patientEmail.trim()}
                >
                  {emailSending ? "Sending…" : "Send email to patient"}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowEmailPreview((v) => !v)}
                >
                  {showEmailPreview ? "Hide preview" : "Preview email"}
                </button>
              </div>
              {emailStatus && (
                <div className="email-status success">
                  {emailStatus.message}
                  {emailStatus.previewUrl && (
                    <>
                      {" "}
                      <a href={emailStatus.previewUrl} target="_blank" rel="noreferrer">
                        Open email preview →
                      </a>
                    </>
                  )}
                </div>
              )}
              {showEmailPreview && (
                <div className="email-preview-wrap">
                  <iframe
                    title="Patient email preview"
                    className="email-preview-frame"
                    srcDoc={emailPreviewHtml}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <p className="footer-note">
        Demo data only. Sample narratives are fictional (MTSamples-style). Optional{" "}
        <code>OPENAI_API_KEY</code> enables LLM extraction; <code>SMTP_*</code> env vars send
        real emails. Without SMTP, demo mode creates a test inbox with a preview link.
      </p>
    </main>
  );
}
