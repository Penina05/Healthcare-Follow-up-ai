import type { LabResult } from "./types";

/** Sparkline stroke color: green = normal/improving, orange = caution/worsening */
export function sparklineColor(lab: LabResult): string {
  if (lab.status === "normal") return "#059669";
  return "#ea580c";
}

export function parseLabNumeric(value: string): number | null {
  const n = parseFloat(value.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function buildHistoryFromValue(
  current: number,
  trend: LabResult["trend"],
  points = 6
): number[] {
  const history: number[] = [];
  const step =
    trend === "up" ? -Math.abs(current * 0.06) : trend === "down" ? Math.abs(current * 0.06) : 0;
  for (let i = 0; i < points - 1; i++) {
    const offset = step * (points - 1 - i);
    history.push(Math.round((current + offset) * 10) / 10);
  }
  history.push(current);
  return history;
}
