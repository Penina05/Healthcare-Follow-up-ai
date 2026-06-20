import type { FollowUpPlan, SampleNote } from "@/lib/types";
import { countUrgentTasks, getPatientInitials } from "@/lib/sample-notes";

interface PatientSidebarProps {
  patients: SampleNote[];
  activeId: string;
  search: string;
  onSearchChange: (value: string) => void;
  onSelect: (sample: SampleNote) => void;
  plan: FollowUpPlan | null;
  activePatientId: string;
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
          const urgent = countUrgentTasks(
            sample,
            activePatientId === sample.id ? plan?.tasks : undefined
          );
          const isActive = activeId === sample.id;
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
                  {urgent > 0 && (
                    <span className="sidebar-urgent" title={`${urgent} urgent items`}>
                      <span className="urgency-dot high" />
                      {urgent}
                    </span>
                  )}
                </div>
                <div className="sidebar-patient-bottom">
                  <span>Last visit {sample.snapshot.lastVisit}</span>
                  <span className={`priority-dot ${sample.truthLayer.priority}`} />
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
