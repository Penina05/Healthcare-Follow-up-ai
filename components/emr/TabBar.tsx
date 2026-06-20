import type { ClinicalTab } from "@/lib/types";

const TABS: { id: ClinicalTab; label: string; color: string }[] = [
  { id: "notes", label: "Visit Notes", color: "blue" },
  { id: "followup", label: "Follow-Up Plan", color: "purple" },
  { id: "labs", label: "Lab Results", color: "green" },
  { id: "email", label: "Email", color: "amber" },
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
          className={`tab-btn tab-${tab.color} ${active === tab.id ? "active" : ""}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
