"use client";

import { useMemo, useState } from "react";
import { SAMPLE_NOTES } from "@/lib/sample-notes";
import {
  buildEmailDraft,
  extractVisitResults,
  plainTextToHtml,
} from "@/lib/email-template";
import { extractFollowUpPlanRules } from "@/lib/extractor";
import { enrichFollowUpPlan } from "@/lib/plan-enrichment";
import Image from "next/image";
import { PatientSidebar } from "@/components/emr/PatientSidebar";
import { PatientHeader } from "@/components/emr/PatientHeader";
import { ClinicalSnapshot } from "@/components/emr/ClinicalSnapshot";
import { TabBar } from "@/components/emr/TabBar";
import { VisitNotesTab } from "@/components/emr/VisitNotesTab";
import { FollowUpTab } from "@/components/emr/FollowUpTab";
import { LabResultsTab } from "@/components/emr/LabResultsTab";
import { EmailTab } from "@/components/emr/EmailTab";
import type { ClinicalTab, FollowUpPlan, SampleNote } from "@/lib/types";

function emailInputFor(sample: SampleNote, note: string, plan: FollowUpPlan) {
  return {
    patientName: sample.patient.name,
    patientEmail: sample.patient.email,
    visitTitle: sample.title,
    visitDate: sample.lastVisit,
    resultsSummary: extractVisitResults(note),
    plan,
  };
}

function planFromNoteText(noteText: string, sample: SampleNote): FollowUpPlan | null {
  const trimmed = noteText.trim();
  if (trimmed.length < 20) return null;
  const nextPlan = extractFollowUpPlanRules(trimmed);
  if (!nextPlan.tasks.length) return null;
  const enriched = enrichFollowUpPlan(nextPlan, sample, trimmed);
  return {
    ...enriched,
    extractedAt: `${sample.lastVisit}T12:00:00.000Z`,
  };
}

const FIRST_SAMPLE = SAMPLE_NOTES[0];
const BOOT_PLAN = planFromNoteText(FIRST_SAMPLE.note, FIRST_SAMPLE);
const BOOT_EMAIL = BOOT_PLAN
  ? buildEmailDraft(emailInputFor(FIRST_SAMPLE, FIRST_SAMPLE.note, BOOT_PLAN))
  : { subject: "", body: "" };

export default function HomePage() {
  const [note, setNote] = useState(FIRST_SAMPLE.note);
  const [activeSample, setActiveSample] = useState<SampleNote>(FIRST_SAMPLE);
  const [plan, setPlan] = useState<FollowUpPlan | null>(BOOT_PLAN);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(
    BOOT_PLAN
      ? `Loaded ${FIRST_SAMPLE.patient.name} — ${BOOT_PLAN.tasks.length} follow-up tasks ready.`
      : null
  );
  const [patientEmail, setPatientEmail] = useState(FIRST_SAMPLE.patient.email);
  const [emailSubject, setEmailSubject] = useState(BOOT_EMAIL.subject);
  const [emailBody, setEmailBody] = useState(BOOT_EMAIL.body);
  const [emailSending, setEmailSending] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    message: string;
    previewUrl?: string;
  } | null>(null);
  const [emailSentFor, setEmailSentFor] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<ClinicalTab>("followup");
  const [search, setSearch] = useState("");
  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [checkedKeys, setCheckedKeys] = useState<Set<string>>(new Set());

  function resetCheckedKeys() {
    setCheckedKeys(new Set());
  }

  function toggleCheckedKey(key: string) {
    setCheckedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function checkAllPlanItems(currentPlan: FollowUpPlan) {
    const all = new Set<string>();
    currentPlan.tasks.forEach((t) => all.add(`task:${t.id}`));
    setCheckedKeys(all);
  }

  function planSourceLabel(source: FollowUpPlan["source"]): string {
    if (source === "gemini") return "Gemini-enhanced";
    if (source === "llm") return "AI-enhanced";
    return "standard";
  }

  const wordCount = useMemo(() => note.trim().split(/\s+/).filter(Boolean).length, [note]);

  const emailPreviewHtml = useMemo(() => {
    if (!emailSubject && !emailBody) return "";
    return plainTextToHtml(emailBody, emailSubject);
  }, [emailSubject, emailBody]);

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SAMPLE_NOTES;
    return SAMPLE_NOTES.filter(
      (s) =>
        s.patient.name.toLowerCase().includes(q) ||
        s.patient.mrn.toLowerCase().includes(q) ||
        s.condition.toLowerCase().includes(q)
    );
  }, [search]);

  function initEmailDraft(nextPlan: FollowUpPlan, sample = activeSample, noteText = note) {
    const draft = buildEmailDraft(emailInputFor(sample, noteText, nextPlan));
    setEmailSubject(draft.subject);
    setEmailBody(draft.body);
  }

  function applyPlanFromNote(noteText: string, sample: SampleNote): FollowUpPlan | null {
    const nextPlan = planFromNoteText(noteText, sample);
    if (!nextPlan) return null;
    setPlan(nextPlan);
    initEmailDraft(nextPlan, sample, noteText.trim());
    resetCheckedKeys();
    return nextPlan;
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
      const localPlan = planFromNoteText(trimmed, activeSample);
      if (!localPlan) {
        throw new Error(
          "No follow-up items found. Add a PLAN section with bullet points."
        );
      }

      setPlan(localPlan);
      initEmailDraft(localPlan, activeSample, trimmed);
      resetCheckedKeys();
      setSuccess(
        `Follow-up plan generated — ${localPlan.tasks.length} task${localPlan.tasks.length > 1 ? "s" : ""} found.`
      );
      setActiveTab("followup");

      try {
        const res = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note: trimmed }),
        });
        if (res.ok) {
          const data = (await res.json()) as FollowUpPlan;
          if (data.tasks?.length) {
            const enriched = enrichFollowUpPlan(data, activeSample, trimmed);
            setPlan(enriched);
            initEmailDraft(enriched, activeSample, trimmed);
            resetCheckedKeys();
            setSuccess(
              `Follow-up plan generated (${planSourceLabel(data.source)}) — ${data.tasks.length} tasks.`
            );
          }
        }
      } catch {
        // Keep local plan
      }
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
    setError(null);
    setSuccess(null);
    setEmailStatus(null);
    setActiveTab("followup");
    resetCheckedKeys();

    const nextPlan = applyPlanFromNote(sample.note, sample);
    if (nextPlan) {
      setSuccess(
        `Loaded ${sample.patient.name} — ${nextPlan.tasks.length} follow-up task${nextPlan.tasks.length > 1 ? "s" : ""} ready.`
      );
    } else {
      setPlan(null);
      setEmailSubject("");
      setEmailBody("");
    }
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
      setEmailSentFor((prev) => ({ ...prev, [activeSample.id]: true }));
      setEmailStatus({ message: data.message, previewUrl: data.previewUrl });
      setActiveTab("email");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send email");
    } finally {
      setEmailSending(false);
    }
  }

  function handleNoteChange(value: string) {
    setNote(value);
    setPlan(null);
    setSuccess(null);
    setEmailSubject("");
    setEmailBody("");
    resetCheckedKeys();
  }

  return (
    <div className="emr-app">
      <header className="emr-topbar">
        <div className="topbar-brand">
          <span className="brand-logo-wrap">
            <Image
              src="/clinica-logo.png"
              alt="CLINICA"
              width={140}
              height={48}
              className="brand-logo"
              priority
              unoptimized
            />
          </span>
          <div>
            <strong>CLINICA</strong>
            <span>Clinical EMR Dashboard</span>
          </div>
        </div>
        <span className="topbar-badge">Synthetic data only</span>
      </header>

      <div className="emr-layout">
        <PatientSidebar
          patients={filteredPatients}
          activeId={activeSample.id}
          search={search}
          onSearchChange={setSearch}
          onSelect={loadSample}
          plan={plan}
          activePatientId={activeSample.id}
        />

        <main className="emr-workspace">
          <PatientHeader sample={activeSample} />
          <ClinicalSnapshot snapshot={activeSample.snapshot} />

          <div className="clinical-workspace">
            <TabBar active={activeTab} onChange={setActiveTab} />
            <div className="workspace-content">
              {activeTab === "notes" && (
                <VisitNotesTab
                  sample={activeSample}
                  note={note}
                  onNoteChange={handleNoteChange}
                  wordCount={wordCount}
                  loading={loading}
                  onGenerate={extractPlan}
                  error={error}
                  success={success}
                />
              )}
              {activeTab === "followup" && (
                <FollowUpTab
                  plan={plan}
                  sample={activeSample}
                  patientName={activeSample.patient.name}
                  onGoToNotes={() => setActiveTab("notes")}
                  checkedKeys={checkedKeys}
                  onToggle={toggleCheckedKey}
                  onCheckAll={() => plan && checkAllPlanItems(plan)}
                />
              )}
              {activeTab === "labs" && <LabResultsTab labs={activeSample.labs} />}
              {activeTab === "email" && (
                <EmailTab
                  hasPlan={!!plan}
                  patientEmail={patientEmail}
                  onPatientEmailChange={setPatientEmail}
                  emailSubject={emailSubject}
                  onSubjectChange={setEmailSubject}
                  emailBody={emailBody}
                  onBodyChange={setEmailBody}
                  emailPreviewHtml={emailPreviewHtml}
                  showPreview={showEmailPreview}
                  onTogglePreview={() => setShowEmailPreview((v) => !v)}
                  onReset={resetEmailDraft}
                  onSend={sendPatientEmail}
                  emailSending={emailSending}
                  emailStatus={emailStatus}
                  onGoToNotes={() => setActiveTab("notes")}
                />
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
