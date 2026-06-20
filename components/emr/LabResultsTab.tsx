import { LabSparkline } from "./LabSparkline";
import type { LabResult } from "@/lib/types";

interface LabResultsTabProps {
  labs: LabResult[];
}

function trendArrow(trend: LabResult["trend"]): string {
  if (trend === "up") return "↑";
  if (trend === "down") return "↓";
  return "→";
}

export function LabResultsTab({ labs }: LabResultsTabProps) {
  const keyBiomarkers = labs.slice(0, 6);

  return (
    <div className="tab-panel tab-panel-labs">
      <div className="tab-panel-header">
        <div>
          <h3>Lab Results</h3>
          <p className="tab-panel-sub">Key biomarkers and detailed results</p>
        </div>
      </div>

      <div className="lab-card-grid">
        {keyBiomarkers.map((lab) => (
          <div key={lab.name} className={`lab-card status-${lab.status}`}>
            <span className="lab-card-name">{lab.name}</span>
            <span className="lab-card-value">
              {lab.value}
              {lab.unit && <small> {lab.unit}</small>}
            </span>
            <span className="lab-card-ref">Ref: {lab.reference}</span>
            <span className={`lab-status-pill ${lab.status}`}>{lab.status}</span>
            <LabSparkline lab={lab} variant="card" />
          </div>
        ))}
      </div>

      <div className="lab-table-wrap">
        <table className="lab-table">
          <thead>
            <tr>
              <th>Test</th>
              <th>Result</th>
              <th>Unit</th>
              <th>Reference</th>
              <th>Status</th>
              <th>Trend</th>
            </tr>
          </thead>
          <tbody>
            {labs.map((lab) => (
              <tr key={lab.name}>
                <td className="lab-name-cell">{lab.name}</td>
                <td className="lab-value-cell">{lab.value}</td>
                <td>{lab.unit || "—"}</td>
                <td className="muted">{lab.reference}</td>
                <td>
                  <span className={`lab-status-pill ${lab.status}`}>{lab.status}</span>
                </td>
                <td className="lab-trend-cell">
                  <LabSparkline lab={lab} />
                  <span className={`trend-badge trend-${lab.trend}`} title={`Trend ${lab.trend}`}>
                    {trendArrow(lab.trend)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
