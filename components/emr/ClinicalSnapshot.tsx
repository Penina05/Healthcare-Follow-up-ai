import type { ClinicalSnapshotData } from "@/lib/types";

interface ClinicalSnapshotProps {
  snapshot: ClinicalSnapshotData;
}

const CARDS = [
  { key: "lastVisit" as const, label: "Last Visit", tone: "blue" },
  { key: "nextVisit" as const, label: "Next Visit", tone: "purple" },
  { key: "hba1c" as const, label: "HbA1c", tone: "green" },
  { key: "bloodPressure" as const, label: "Blood Pressure", tone: "teal" },
  { key: "activeAlerts" as const, label: "Active Alerts", tone: "red" },
];

export function ClinicalSnapshot({ snapshot }: ClinicalSnapshotProps) {
  return (
    <div className="clinical-snapshot">
      {CARDS.map((card) => (
        <div key={card.key} className={`snapshot-card tone-${card.tone}`}>
          <span className="snapshot-label">{card.label}</span>
          <span className="snapshot-value">
            {card.key === "activeAlerts" ? snapshot.activeAlerts : snapshot[card.key]}
          </span>
        </div>
      ))}
    </div>
  );
}
