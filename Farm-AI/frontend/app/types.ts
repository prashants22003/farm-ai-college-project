export type WeatherRequest = {
  farm_id?: string;
  city?: string;
  lat?: number;
  lon?: number;
};

export type WeatherResponse = {
  current: {
    timestamp: string;
    location: string;
    lat: number;
    lon: number;
    temp_c: number;
    humidity: number;
    wind_speed: number;
    rainfall_mm: number;
    condition: string;
  };
  forecast: Array<{
    timestamp: string;
    temp_c: number;
    humidity: number;
    rainfall_mm: number;
    condition: string;
  }>;
};

export type RecommendationInput = {
  farm_id?: string;
  soil_moisture?: number;
  humidity?: number;
  temperature_c?: number;
  rainfall_mm?: number;
  crop_type: string;
};

export type RecommendationResponse = {
  irrigation_action: "Irrigate Now" | "Delay Irrigation" | "Reduce Flow";
  pest_risk: "Low" | "Medium" | "High";
  confidence: number;
  explanation: string;
  score_breakdown: Record<string, number>;
  ai_rationale?: string | null;
};

export type CropRecord = {
  id: string;
  farm_id: string;
  timestamp: string;
  crop_name: string;
  stage: string;
  water_used_liters: number;
  fertilizer_kg: number;
  note: string;
};

export type ChatResponse = {
  session_id: string;
  mode: "mock" | "llm-disabled" | "gemini";
  reply: string;
  suggestions: string[];
  context_used?: {
    page?: string;
    resolved_farm_id?: string;
    farm_scope?: "auto" | "single" | "global";
    crop_records_count?: number;
    has_weather_context?: boolean;
    latest_crop?: string;
  };
  resolved_farm_id?: string | null;
  needs_farm_clarification?: boolean;
  candidate_farms?: string[];
};

export type FieldProfile = {
  schema_version: number;
  field_name: string;
  crop_type: string;
  lat: number;
  lon: number;
  area_hectares: number;
  updated_at: string;
  farm_id?: string | null;
};

export type FarmBoundaryPoint = {
  lat: number;
  lon: number;
};

export type FarmSummary = {
  farm_id: string;
  name: string;
  crop_type: string;
  status: "optimal" | "warning" | "critical";
  lat: number;
  lon: number;
  area_hectares: number;
  latest_moisture?: number | null;
  latest_temperature_c?: number | null;
  latest_updated_at?: string | null;
};

export type FarmProfile = {
  farm_id: string;
  name: string;
  crop_type: string;
  lat: number;
  lon: number;
  area_hectares: number;
  boundaries: FarmBoundaryPoint[];
  status: "optimal" | "warning" | "critical";
  created_at: string;
  updated_at: string;
};

export type FarmDevice = {
  device_id: string;
  device_type: "soil_probe" | "weather_node" | "flow_meter" | "gateway";
  status: "working" | "degraded" | "offline";
  battery_pct: number;
  last_seen: string;
  notes: string;
};

export type TelemetrySnapshot = {
  farm_id: string;
  timestamp: string;
  soil_moisture: number;
  humidity: number;
  temperature_c: number;
  rainfall_mm: number;
  wind_speed: number;
  irrigation_active: boolean;
};
