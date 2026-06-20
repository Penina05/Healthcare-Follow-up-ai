import type { SampleNote } from "@/lib/types";
import { getPatientInitials } from "@/lib/sample-notes";

interface PatientSidebarProps {
  patients: SampleNote[];
  activeId: string;
  search: string;
  onSearchChange: (value: string) => void;
  onSelect: (sample: SampleNote) => void;
  plan?: never;          // kept for backwards compat — no longer used
  activePatientId?: never;
}

function priorityLabel(priority: "high" | "medium" | "low"): string {
  if (priority === "high") return "Urgent";
  if (priority === "medium") return "Caution";
  return "";
}

/**
 * Derive priority purely from lab results so it is consistent
 * whether the patient is selected or not.
 * high   = any abnormal lab result
 * medium = any caution-level lab result (but no abnormal)
 * low    = all results normal (no badge shown)
 */
function resolvePriority(sample: SampleNote): "high" | "medium" | "low" {
  if (sample.labs.some((l) => l.status === "abnormal")) return "high";
  if (sample.labs.some((l) => l.status === "caution")) return "medium";
  return "low";
}

export function PatientSidebar({
  patients,
  activeId,
  search,
  onSearchChange,
  onSelect,
  plan,
  activePatientId,
}: PatientSidebarProps) {
  return (
    <aside className="emr-sidebar">
      <div className="sidebar-header">
        <h2>Patients</h2>
        <span className="sidebar-count">{patients.length}</span>
      </div>
      <input
        type="search"
        className="sidebar-search"
        placeholder="Search name or MRN…"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        aria-label="Search patients"
      />
      <ul className="sidebar-list">
        {patients.map((sample) => {
          const isActive = activeId === sample.id;
          const priority = resolvePriority(sample);
          const label = priorityLabel(priority);
          return (
            <li key={sample.id}>
              <button
                type="button"
                className={`sidebar-patient ${isActive ? "active" : ""}`}
                onClick={() => onSelect(sample)}
              >
                <div className="sidebar-patient-top">
                  <div className="patient-avatar sm">{getPatientInitials(sample.patient.name)}</div>
                  <div className="sidebar-patient-info">
                    <span className="sidebar-patient-name">{sample.patient.name}</span>
                    <span className="sidebar-patient-meta">
                      {sample.patient.age}y · {sample.patient.mrn}
                    </span>
                  </div>
                </div>
                <div className="sidebar-patient-bottom">
                  <span>Last visit {sample.snapshot.lastVisit}</span>
                  {label && (
                    <span className={`priority-badge priority-${priority} priority-badge-sm`}>
                      {label}
                    </span>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
