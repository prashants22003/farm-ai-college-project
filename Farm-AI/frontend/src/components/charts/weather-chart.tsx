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

export function WeatherChart({
  labels,
  temperatureData,
  rainfallData,
}: {
  labels: string[];
  temperatureData: number[];
  rainfallData: number[];
}) {
  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: "Temperature (C)",
            data: temperatureData,
            borderColor: "#166534",
            backgroundColor: "#166534",
            tension: 0.3,
          },
          {
            label: "Rainfall (mm)",
            data: rainfallData,
            borderColor: "#854d0e",
            backgroundColor: "#854d0e",
            tension: 0.3,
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
