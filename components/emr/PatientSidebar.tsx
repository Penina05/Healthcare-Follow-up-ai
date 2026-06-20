import type { FollowUpPlan, SampleNote } from "@/lib/types";
import { getPatientInitials } from "@/lib/sample-notes";

interface PatientSidebarProps {
  patients: SampleNote[];
  activeId: string;
  search: string;
  onSearchChange: (value: string) => void;
  onSelect: (sample: SampleNote) => void;
  plan: FollowUpPlan | null;
  activePatientId: string;
}

function priorityLabel(priority: "high" | "medium" | "low"): string {
  if (priority === "high") return "High priority";
  if (priority === "medium") return "Medium priority";
  return "Low priority";
}

function resolvePriority(
  sample: SampleNote,
  plan: FollowUpPlan | null,
  isActive: boolean
): "high" | "medium" | "low" {
  if (isActive && plan?.tasks.length) {
    if (plan.tasks.some((t) => t.priority === "high")) return "high";
    if (plan.tasks.some((t) => t.priority === "medium")) return "medium";
    return "low";
  }
  return sample.truthLayer.priority;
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
          const priority = resolvePriority(
            sample,
            activePatientId === sample.id ? plan : null,
            isActive
          );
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
                  <span className={`priority-badge priority-${priority} priority-badge-sm`}>
                    {priorityLabel(priority)}
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
