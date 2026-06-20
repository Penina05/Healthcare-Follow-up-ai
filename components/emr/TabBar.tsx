import type { ClinicalTab } from "@/lib/types";

const TABS: { id: ClinicalTab; label: string }[] = [
  { id: "notes", label: "Visit Notes" },
  { id: "followup", label: "Follow-Up Plan" },
  { id: "labs", label: "Lab Results" },
  { id: "email", label: "Email" },
];

interface TabBarProps {
  active: ClinicalTab;
  onChange: (tab: ClinicalTab) => void;
}

export function TabBar({ active, onChange }: TabBarProps) {
  return (
    <div className="tab-bar" role="tablist">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className={`tab-btn tab-blue ${active === tab.id ? "active" : ""}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
