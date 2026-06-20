import type { SampleNote } from "@/lib/types";

interface VisitNotesTabProps {
  sample: SampleNote;
  note: string;
  onNoteChange: (value: string) => void;
  wordCount: number;
  loading: boolean;
  onGenerate: () => void;
  error: string | null;
  success: string | null;
}

export function VisitNotesTab({
  sample,
  note,
  onNoteChange,
  wordCount,
  loading,
  onGenerate,
  error,
  success,
}: VisitNotesTabProps) {
  return (
    <div className="tab-panel tab-panel-notes">
      <div className="tab-panel-header">
        <div>
          <h3>{sample.title}</h3>
          <p className="tab-panel-sub">{sample.specialty} · Synthetic visit documentation</p>
        </div>
        <button
          type="button"
          className="btn btn-blue"
          onClick={onGenerate}
          disabled={loading || note.trim().length < 20}
        >
          {loading ? "Generating…" : "Follow-Up Plan"}
        </button>
      </div>
      <div className="clinical-document">
        <textarea
          className="clinical-note-editor"
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          aria-label="Clinical visit note"
        />
      </div>
      <div className="tab-panel-footer">
        <span className="muted">{wordCount} words</span>
        {error && <p className="msg-error">{error}</p>}
        {success && <p className="msg-success">{success}</p>}
      </div>
    </div>
  );
}
