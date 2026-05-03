import type { RecommendationInput } from "@/app/types";

export type DemoScenario = {
  id: string;
  title: string;
  description: string;
  objective: string;
  assumptions: string[];
  expected_outcome: string;
  recommended_actions: string[];
  payload: RecommendationInput;
};

export const demoScenarios: DemoScenario[] = [
  {
    id: "heatwave",
    title: "Heatwave irrigation emergency",
    description: "A dry heatwave with high evapotranspiration and rapidly falling moisture.",
    objective: "Prevent crop stress while minimizing water wastage.",
    assumptions: ["No rain expected in 24h", "Field drainage is moderate"],
    expected_outcome: "Immediate irrigation recommendation with low pest pressure.",
    recommended_actions: ["Irrigate now in short cycles", "Recheck soil moisture after 4 hours"],
    payload: {
      soil_moisture: 24,
      humidity: 35,
      temperature_c: 41,
      rainfall_mm: 0,
      crop_type: "Maize",
    },
  },
  {
    id: "humid",
    title: "Pest-risk humid week",
    description: "Sustained humidity and rain increase disease and fungal pressure.",
    objective: "Balance irrigation need against elevated pest risk.",
    assumptions: ["Leaf wetness duration is high", "Crop canopy is dense"],
    expected_outcome: "Reduced irrigation urgency but medium/high pest alert.",
    recommended_actions: ["Delay unnecessary watering", "Monitor fungal symptoms daily"],
    payload: {
      soil_moisture: 46,
      humidity: 82,
      temperature_c: 30,
      rainfall_mm: 18,
      crop_type: "Paddy",
    },
  },
  {
    id: "balanced",
    title: "Balanced low-risk week",
    description: "Moderate weather and stable moisture support normal growth.",
    objective: "Maintain efficient operations with minimal intervention.",
    assumptions: ["Regular field monitoring in place", "No unusual pest reports"],
    expected_outcome: "Delay or reduce irrigation with low pest risk.",
    recommended_actions: ["Maintain regular checks", "Optimize water schedule by zone"],
    payload: {
      soil_moisture: 58,
      humidity: 52,
      temperature_c: 27,
      rainfall_mm: 4,
      crop_type: "Groundnut",
    },
  },
];
