"use client";

import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

export function CropTrendChart({
  labels,
  waterSeries,
  fertilizerSeries,
}: {
  labels: string[];
  waterSeries: number[];
  fertilizerSeries: number[];
}) {
  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: "Water (L)",
            data: waterSeries,
            borderColor: "#1B4332",
            backgroundColor: "#1B4332",
            tension: 0.25,
          },
          {
            label: "Fertilizer (kg)",
            data: fertilizerSeries,
            borderColor: "#FF9F1C",
            backgroundColor: "#FF9F1C",
            tension: 0.25,
          },
        ],
      }}
      options={{
        responsive: true,
        plugins: {
          legend: { position: "top" },
        },
      }}
    />
  );
}
