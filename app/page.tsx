"use client";

import { useMemo, useRef, useState } from "react";
import { SAMPLE_NOTES, getPatientInitials } from "@/lib/sample-notes";
import {
  buildEmailDraft,
  extractVisitResults,
  plainTextToHtml,
} from "@/lib/email-template";
import { extractFollowUpPlanRules } from "@/lib/extractor";
import type { FollowUpPlan, SampleNote } from "@/lib/types";

function urgencyClass(priority: "high" | "medium" | "low"): string {
  return priority;
}

function formatDate(iso: string): string {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function emailInputFor(sample: SampleNote, note: string, plan: FollowUpPlan) {
  return {
    patientName: sample.patient.name,
    patientEmail: sample.patient.email,
    visitTitle: sample.title,
    resultsSummary: extractVisitResults(note),
    plan,
  };
}

export default function HomePage() {
  const [note, setNote] = useState(SAMPLE_NOTES[0].note);
  const [activeSample, setActiveSample] = useState<SampleNote>(SAMPLE_NOTES[0]);
  const [plan, setPlan] = useState<FollowUpPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [patientEmail, setPatientEmail] = useState(SAMPLE_NOTES[0].patient.email);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    message: string;
    previewUrl?: string;
  } | null>(null);

  const planSectionRef = useRef<HTMLElement>(null);
  const emailSectionRef = useRef<HTMLElement>(null);

  const wordCount = useMemo(() => note.trim().split(/\s+/).filter(Boolean).length, [note]);

  const emailPreviewHtml = useMemo(() => {
    if (!emailSubject && !emailBody) return "";
    return plainTextToHtml(emailBody, emailSubject);
  }, [emailSubject, emailBody]);

  function initEmailDraft(nextPlan: FollowUpPlan, sample = activeSample, noteText = note) {
    const draft = buildEmailDraft(emailInputFor(sample, noteText, nextPlan));
    setEmailSubject(draft.subject);
    setEmailBody(draft.body);
  }

  function resetEmailDraft() {
    if (!plan) return;
    initEmailDraft(plan);
    setEmailStatus(null);
  }

  async function extractPlan() {
    setLoading(true);
    setError(null);
    setSuccess(null);
    setEmailStatus(null);

    const trimmed = note.trim();
    if (trimmed.length < 20) {
      setError("Visit note is too short. Please include at least a few lines.");
      setLoading(false);
      return;
    }

    try {
      // Client-side extraction — works instantly without API
      const localPlan = extractFollowUpPlanRules(trimmed);
      if (!localPlan.tasks.length) {
        throw new Error(
          "No follow-up items found. Add a PLAN section with bullet points (e.g. labs, medications, follow-up visits)."
        );
      }

      setPlan(localPlan);
      initEmailDraft(localPlan, activeSample, trimmed);
      setSuccess(
        `Follow-up plan generated — ${localPlan.tasks.length} task${localPlan.tasks.length > 1 ? "s" : ""} found. Review the email below before sending.`
      );

      // Optionally upgrade with LLM if API is available
      try {
        const res = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note: trimmed }),
        });
        if (res.ok) {
          const data = (await res.json()) as FollowUpPlan;
          if (data.tasks?.length) {
            setPlan(data);
            initEmailDraft(data, activeSample, trimmed);
            setSuccess(
              `Follow-up plan generated (${data.source === "llm" ? "AI-enhanced" : "standard"}) — ${data.tasks.length} tasks. Review the email below.`
            );
          }
        }
      } catch {
        // Keep local plan — already set
      }

      setTimeout(() => {
        planSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setPlan(null);
      setEmailSubject("");
      setEmailBody("");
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
    setSuccess(null);
    setEmailStatus(null);
    setEmailSubject("");
    setEmailBody("");
  }

  async function sendPatientEmail() {
    if (!plan || !emailSubject.trim() || !emailBody.trim()) return;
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
          subject: emailSubject.trim(),
          text: emailBody.trim(),
          html: plainTextToHtml(emailBody.trim(), emailSubject.trim()),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send email");
      setEmailStatus({ message: data.message, previewUrl: data.previewUrl });
      emailSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send email");
    } finally {
      setEmailSending(false);
    }
  }

  const p = activeSample.patient;

  return (
    <main className="page">
      <header className="hero">
        <span className="hero-badge">Physician dashboard · Synthetic data only</span>
        <h1>FollowUp AI</h1>
        <p>
          Select a patient, review their visit note, generate a follow-up plan, then edit and send
          the patient email.
        </p>
      </header>

      <section className="panel">
        <h2 className="panel-title">Patient list</h2>
        <p className="panel-subtitle">Click a row to load patient details and visit note.</p>
        <table className="patient-roster">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Age / Sex</th>
              <th>Condition</th>
              <th>Specialty</th>
              <th>Last visit</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_NOTES.map((sample) => (
              <tr
                key={sample.id}
                className={activeSample.id === sample.id ? "active" : ""}
                onClick={() => loadSample(sample)}
                onKeyDown={(e) => e.key === "Enter" && loadSample(sample)}
                tabIndex={0}
                role="button"
                aria-pressed={activeSample.id === sample.id}
              >
                <td data-label="Patient">
                  <div className="patient-cell">
                    <div className="patient-avatar">{getPatientInitials(sample.patient.name)}</div>
                    <div>
                      <span className="patient-name">{sample.patient.name}</span>
                      <span className="patient-mrn">MRN {sample.patient.mrn}</span>
                    </div>
                  </div>
                </td>
                <td data-label="Age / Sex">
                  {sample.patient.age} · {sample.patient.sex === "F" ? "Female" : "Male"}
                </td>
                <td data-label="Condition" className="roster-condition">
                  {sample.condition}
                </td>
                <td data-label="Specialty" className="roster-specialty">
                  {sample.specialty}
                </td>
                <td data-label="Last visit">{formatDate(sample.lastVisit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2 className="panel-title">Selected patient & visit note</h2>
        <div className="patient-detail">
          <div className="detail-item">
            <label>Name</label>
            <span className="highlight">{p.name}</span>
          </div>
          <div className="detail-item">
            <label>MRN</label>
            <span>{p.mrn}</span>
          </div>
          <div className="detail-item">
            <label>Age / Sex</label>
            <span>
              {p.age} years · {p.sex === "F" ? "Female" : "Male"}
            </span>
          </div>
          <div className="detail-item">
            <label>Condition</label>
            <span className="highlight">{activeSample.condition}</span>
          </div>
          <div className="detail-item">
            <label>Specialty</label>
            <span>{activeSample.specialty}</span>
          </div>
          <div className="detail-item">
            <label>Last visit</label>
            <span>{formatDate(activeSample.lastVisit)}</span>
          </div>
          <div className="detail-item">
            <label>Email</label>
            <span>{p.email}</span>
          </div>
          <div className="detail-item">
            <label>Phone</label>
            <span>{p.phone}</span>
          </div>
        </div>

        <h3 className="section-heading">{activeSample.title}</h3>
        <textarea
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setPlan(null);
            setSuccess(null);
            setEmailSubject("");
            setEmailBody("");
          }}
          aria-label="Clinical visit note"
          placeholder="Paste a synthetic visit note PLAN section..."
        />
        <div className="toolbar">
          <button
            type="button"
            className="btn-primary"
            onClick={extractPlan}
            disabled={loading || note.trim().length < 20}
          >
            {loading ? "Generating…" : "Generate follow-up plan"}
          </button>
          <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>{wordCount} words</span>
        </div>
        {error && <p className="error-text">{error}</p>}
        {success && <p className="success-text">{success}</p>}
      </section>

      <section className="panel" ref={planSectionRef}>
        <h2 className="panel-title">Follow-up action plan</h2>

        {!plan ? (
          <div className="empty-state">
            Click <strong style={{ color: "var(--royal)" }}>Generate follow-up plan</strong> above
            to extract tasks ranked by urgency.
          </div>
        ) : (
          <>
            <div className="meta-row">
              <span>
                Engine: {plan.source === "llm" ? "LLM (OpenAI)" : "Rule-based extractor"}
              </span>
              <span>{new Date(plan.extractedAt).toLocaleString()}</span>
            </div>

            <div className="urgency-legend">
              <span className="urgency-legend-item">
                <span className="urgency-dot high" /> High urgency (red)
              </span>
              <span className="urgency-legend-item">
                <span className="urgency-dot medium" /> Medium urgency (orange)
              </span>
              <span className="urgency-legend-item">
                <span className="urgency-dot low" /> Low urgency (green)
              </span>
            </div>

            <div className="summary-box">
              <strong>Summary for {p.name}: </strong>
              {plan.patientFriendlySummary}
            </div>

            <div className="task-list">
              {plan.tasks.map((task) => (
                <article key={task.id} className={`task urgency-${urgencyClass(task.priority)}`}>
                  <div className="task-head">
                    <div className="task-title">{task.title}</div>
                    <span className={`urgency-pill ${task.priority}`}>{task.priority} urgency</span>
                  </div>
                  <div className="task-desc">{task.description}</div>
                  <div className={`task-timing ${task.priority}`}>
                    ⏰ {task.dueDateLabel} · {task.category}
                  </div>
                </article>
              ))}
            </div>

            <h3 className="section-heading">Follow-up checklist</h3>
            <ul className="checklist">
              {plan.checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="panel email-panel" ref={emailSectionRef}>
        <h2 className="panel-title">Patient email</h2>
        <p className="panel-subtitle">
          Auto-generated from the follow-up plan. Edit the subject and message before sending.
        </p>

        {!plan ? (
          <div className="empty-state">
            Generate a follow-up plan first — the patient email will appear here for you to review
            and edit.
          </div>
        ) : (
          <>
            <label className="email-label" htmlFor="patient-email">
              Send to
            </label>
            <input
              id="patient-email"
              type="email"
              className="email-input email-input-wide"
              value={patientEmail}
              onChange={(e) => setPatientEmail(e.target.value)}
              placeholder="patient@example.com"
            />

            <label className="email-label" htmlFor="email-subject">
              Subject
            </label>
            <input
              id="email-subject"
              type="text"
              className="email-input email-input-wide"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
            />

            <div className="email-editor-grid">
              <div>
                <label className="email-label" htmlFor="email-body">
                  Message (editable)
                </label>
                <textarea
                  id="email-body"
                  className="email-body-editor"
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  rows={18}
                />
              </div>
              <div>
                <label className="email-label">Live preview</label>
                <div className="email-preview-wrap">
                  <iframe
                    title="Patient email preview"
                    className="email-preview-frame"
                    srcDoc={emailPreviewHtml}
                  />
                </div>
              </div>
            </div>

            <div className="toolbar" style={{ marginTop: "0.85rem" }}>
              <button
                type="button"
                className="btn-primary"
                onClick={sendPatientEmail}
                disabled={emailSending || !patientEmail.trim() || !emailSubject.trim() || !emailBody.trim()}
              >
                {emailSending ? "Sending…" : "Send email to patient"}
              </button>
              <button type="button" className="btn-secondary" onClick={resetEmailDraft}>
                Reset to auto-generated
              </button>
            </div>

            {emailStatus && (
              <div className="email-status success">
                {emailStatus.message}
                {emailStatus.previewUrl && (
                  <>
                    {" "}
                    <a href={emailStatus.previewUrl} target="_blank" rel="noreferrer">
                      Open sent email preview →
                    </a>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </section>

      <p className="footer-note">
        Demo data only — fictional patients. Urgency: red = act soon, orange = moderate, green =
        routine follow-up.
      </p>
    </main>
  );
}
