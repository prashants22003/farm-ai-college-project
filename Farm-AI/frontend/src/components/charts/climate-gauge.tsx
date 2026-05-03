"use client";

import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import { Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);

export function ClimateGauge({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  const safeValue = Math.max(0, Math.min(max, value));
  return (
    <div className="space-y-2">
      <div className="mx-auto max-w-[170px]">
        <Doughnut
          data={{
            labels: [label, "Remaining"],
            datasets: [
              {
                data: [safeValue, Math.max(0, max - safeValue)],
                backgroundColor: ["#1B4332", "#E9ECEF"],
                borderWidth: 0,
              },
            ],
          }}
          options={{
            cutout: "72%",
            plugins: { legend: { display: false } },
          }}
        />
      </div>
      <p className="text-center text-xs text-[#1b4332]/70">{label}</p>
      <p className="text-center text-3xl font-bold text-[#1b4332]">{safeValue.toFixed(1)}</p>
    </div>
  );
}
