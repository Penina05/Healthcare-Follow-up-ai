"use client";

import {
  Line,
  LineChart,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LabResult } from "@/lib/types";
import { sparklineColor } from "@/lib/lab-utils";

interface LabSparklineProps {
  lab: LabResult;
  variant?: "card" | "table";
}

function parseRefRange(ref: string): { min?: number; max?: number } {
  const range = ref.match(/^([\d.]+)\s*[-–]\s*([\d.]+)$/);
  if (range) return { min: parseFloat(range[1]), max: parseFloat(range[2]) };
  const lt = ref.match(/^[<≤]\s*([\d.]+)/);
  if (lt) return { max: parseFloat(lt[1]) };
  const gt = ref.match(/^[>≥]\s*([\d.]+)/);
  if (gt) return { min: parseFloat(gt[1]) };
  return {};
}

function visitLabel(index: number, total: number): string {
  if (index === total - 1) return "Now";
  return `V${index + 1}`;
}

export function LabSparkline({ lab, variant = "table" }: LabSparklineProps) {
  const color = sparklineColor(lab);
  const total = lab.history.length;
  const data = lab.history.map((value, index) => ({
    visit: visitLabel(index, total),
    value,
  }));

  // Shared tooltip formatter
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tooltipFormatter = (val: any) =>
    [`${val} ${lab.unit}`, lab.name] as [string, string];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const labelFormatter = (label: any) =>
    label === "Now" ? "Current visit" : String(label);

  if (variant === "card") {
    const { min: refMin, max: refMax } = parseRefRange(lab.reference);
    const allValues = lab.history;
    const dataMin = Math.min(...allValues);
    const dataMax = Math.max(...allValues);
    const domainMin = Math.min(dataMin, refMin ?? dataMin) * 0.92;
    const domainMax = Math.max(dataMax, refMax ?? dataMax) * 1.08;

    return (
      <div className="lab-sparkline lab-sparkline-card" aria-label={`${lab.name} history`}>
        <ResponsiveContainer width="100%" height={80}>
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: -8 }}>
            {refMin != null && refMax != null && (
              <ReferenceArea
                y1={refMin}
                y2={refMax}
                fill="#dcfce7"
                fillOpacity={0.45}
                strokeOpacity={0}
              />
            )}
            {refMin != null && refMax == null && (
              <ReferenceLine y={refMin} stroke="#059669" strokeDasharray="3 3" strokeWidth={1} />
            )}
            {refMax != null && refMin == null && (
              <ReferenceLine y={refMax} stroke="#059669" strokeDasharray="3 3" strokeWidth={1} />
            )}

            <XAxis
              dataKey="visit"
              tick={{ fontSize: 9, fill: "#94a3b8" }}
              axisLine={false}
              tickLine={false}
              interval={0}
            />
            <YAxis domain={[domainMin, domainMax]} hide />
            <Tooltip
              contentStyle={{
                fontSize: "0.75rem",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                padding: "4px 8px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              }}
              formatter={tooltipFormatter}
              labelFormatter={labelFormatter}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              dot={(props: any) => {
                const { cx, cy, index } = props;
                if (cx == null || cy == null) return <g key={index} />;
                const isLast = index === total - 1;
                return (
                  <circle
                    key={index}
                    cx={cx}
                    cy={cy}
                    r={isLast ? 5 : 3}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth={isLast ? 2 : 1}
                  />
                );
              }}
              activeDot={{ r: 5, fill: color, stroke: "#fff", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // table variant — compact sparkline
  return (
    <div className="lab-sparkline" aria-label={`${lab.name} trend`}>
      <ResponsiveContainer width="100%" height={36}>
        <LineChart data={data} margin={{ top: 6, right: 8, bottom: 6, left: 4 }}>
          <Tooltip
            contentStyle={{
              fontSize: "0.72rem",
              borderRadius: "6px",
              border: "1px solid #e2e8f0",
              padding: "3px 7px",
            }}
            formatter={tooltipFormatter}
            labelFormatter={labelFormatter}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            dot={(props: any) => {
              const { cx, cy, index } = props;
              if (index !== total - 1 || cx == null || cy == null) return <g key={index} />;
              return (
                <circle
                  key={index}
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              );
            }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
