"use client";

import { Line, LineChart, ResponsiveContainer } from "recharts";
import type { LabResult } from "@/lib/types";
import { sparklineColor } from "@/lib/lab-utils";

interface LabSparklineProps {
  lab: LabResult;
}

export function LabSparkline({ lab }: LabSparklineProps) {
  const data = lab.history.map((value, index) => ({ index, value }));
  const color = sparklineColor(lab);
  const lastIndex = data.length - 1;

  return (
    <div className="lab-sparkline" aria-label={`${lab.name} trend`}>
      <ResponsiveContainer width="100%" height={36}>
        <LineChart data={data} margin={{ top: 6, right: 8, bottom: 6, left: 4 }}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={({ cx, cy, index }) => {
              if (index !== lastIndex || cx == null || cy == null) return null;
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
