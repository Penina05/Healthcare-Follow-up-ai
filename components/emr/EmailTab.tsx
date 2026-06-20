interface EmailTabProps {
  hasPlan: boolean;
  patientEmail: string;
  onPatientEmailChange: (v: string) => void;
  emailSubject: string;
  onSubjectChange: (v: string) => void;
  emailBody: string;
  onBodyChange: (v: string) => void;
  emailPreviewHtml: string;
  showPreview: boolean;
  onTogglePreview: () => void;
  onReset: () => void;
  onSend: () => void;
  emailSending: boolean;
  emailStatus: { message: string; previewUrl?: string } | null;
  onGoToNotes: () => void;
}

export function EmailTab({
  hasPlan,
  patientEmail,
  onPatientEmailChange,
  emailSubject,
  onSubjectChange,
  emailBody,
  onBodyChange,
  emailPreviewHtml,
  showPreview,
  onTogglePreview,
  onReset,
  onSend,
  emailSending,
  emailStatus,
  onGoToNotes,
}: EmailTabProps) {
  if (!hasPlan) {
    return (
      <div className="tab-empty">
        <p>Generate a follow-up plan first to draft the patient email.</p>
        <button type="button" className="btn btn-amber" onClick={onGoToNotes}>
          Go to Visit Notes
        </button>
      </div>
    );
  }

  return (
    <div className="tab-panel tab-panel-email">
      <div className="tab-panel-header">
        <div>
          <h3>Patient Email</h3>
          <p className="tab-panel-sub">Review, edit, and send follow-up communication</p>
        </div>
      </div>

      <div className="email-meta-grid">
        <label>
          <span>To</span>
          <input
            type="email"
            value={patientEmail}
            onChange={(e) => onPatientEmailChange(e.target.value)}
          />
        </label>
        <label>
          <span>From</span>
          <input type="text" value="FollowUp Clinic <care@followup.demo>" readOnly className="readonly" />
        </label>
        <label className="full-width">
          <span>Subject</span>
          <input
            type="text"
            value={emailSubject}
            onChange={(e) => onSubjectChange(e.target.value)}
          />
        </label>
      </div>

      <div className={`email-compose ${showPreview ? "with-preview" : ""}`}>
        <label className="email-body-label">
          <span>Message</span>
          <textarea
            className="email-body-editor"
            value={emailBody}
            onChange={(e) => onBodyChange(e.target.value)}
            rows={16}
          />
        </label>
        {showPreview && (
          <div className="email-preview-wrap">
            <span className="preview-label">Preview</span>
            <iframe title="Email preview" className="email-preview-frame" srcDoc={emailPreviewHtml} />
          </div>
        )}
      </div>

      <div className="email-action-bar">
        <button type="button" className="btn btn-ghost" onClick={onReset}>
          Reset draft
        </button>
        <button type="button" className="btn btn-ghost" onClick={onTogglePreview}>
          {showPreview ? "Hide preview" : "Preview"}
        </button>
        <button
          type="button"
          className="btn btn-amber"
          onClick={onSend}
          disabled={emailSending || !patientEmail.trim() || !emailSubject.trim() || !emailBody.trim()}
        >
          {emailSending ? "Sending…" : "Send email"}
        </button>
      </div>

      {emailStatus && (
        <div className="msg-success email-sent-msg">
          {emailStatus.message}
          {emailStatus.previewUrl && (
            <>
              {" "}
              <a href={emailStatus.previewUrl} target="_blank" rel="noreferrer">
                View sent email →
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
