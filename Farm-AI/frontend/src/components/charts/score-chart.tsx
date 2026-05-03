"use client";

import { ArcElement, Chart as ChartJS, Legend, Tooltip } from "chart.js";
import { Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);

export function ScoreChart({ irrigationScore, pestScore }: { irrigationScore: number; pestScore: number }) {
  const irrigationPercent = Math.round(Math.max(0, Math.min(1, irrigationScore)) * 100);
  const pestPercent = Math.round(Math.max(0, Math.min(1, pestScore)) * 100);
  return (
    <Doughnut
      data={{
        labels: ["Irrigation Pressure", "Pest Pressure"],
        datasets: [
          {
            data: [irrigationPercent, pestPercent],
            backgroundColor: ["#166534", "#b45309"],
          },
        ],
      }}
    />
  );
}
