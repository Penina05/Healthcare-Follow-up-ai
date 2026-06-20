import type { SampleNote } from "@/lib/types";

function formatDob(iso: string): string {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

interface PatientHeaderProps {
  sample: SampleNote;
}

export function PatientHeader({ sample }: PatientHeaderProps) {
  const p = sample.patient;
  return (
    <header className="patient-header">
      <div className="patient-header-main">
        <div className="patient-avatar lg">{p.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}</div>
        <div>
          <h1 className="patient-header-name">{p.name}</h1>
          <div className="patient-header-meta">
            <span>MRN {p.mrn}</span>
            <span>{p.age} years old</span>
            <span>DOB {formatDob(p.dob)}</span>
            <span>{p.sex === "F" ? "Female" : "Male"}</span>
          </div>
          <div className="patient-header-contact">
            <span>{p.phone}</span>
            <span>{p.email}</span>
            <span>Attending: {sample.attendingPhysician}</span>
          </div>
        </div>
      </div>
      <div className="patient-header-tags">
        <div className="tag-group">
          <span className="tag-label">Conditions</span>
          <div className="condition-tags">
            {sample.conditions.map((c) => (
              <span key={c} className="condition-tag">{c}</span>
            ))}
          </div>
        </div>
        {sample.allergies.length > 0 && (
          <div className="tag-group">
            <span className="tag-label">Allergies</span>
            <div className="allergy-tags">
              {sample.allergies.map((a) => (
                <span key={a} className="allergy-tag">{a}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
