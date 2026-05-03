import type {
  ChatResponse,
  CropRecord,
  FarmDevice,
  FarmProfile,
  FarmSummary,
  FieldProfile,
  RecommendationInput,
  RecommendationResponse,
  TelemetrySnapshot,
  WeatherRequest,
  WeatherResponse,
} from "@/app/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Request failed");
  }
  return response.json() as Promise<T>;
}

export const api = {
  getHealth: () => request("/health"),
  getWeather: (payload: WeatherRequest) =>
    request<WeatherResponse>("/weather", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getRecommendation: (payload: RecommendationInput) =>
    request<RecommendationResponse>("/recommendations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getCropRecords: (farm_id?: string) =>
    request<CropRecord[]>(`/records/crops${farm_id ? `?farm_id=${encodeURIComponent(farm_id)}` : ""}`),
  createCropRecord: (payload: Omit<CropRecord, "id" | "timestamp">) =>
    request<CropRecord>("/records/crops", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  chat: (payload: {
    session_id: string;
    message: string;
    page?: string;
    page_context?: Record<string, unknown>;
    farm_id?: string;
    farm_scope?: "auto" | "single" | "global";
  }) =>
    request<ChatResponse>("/chat", { method: "POST", body: JSON.stringify(payload) }),
  getFieldProfile: (farm_id?: string) =>
    request<FieldProfile>(`/fields/profile${farm_id ? `?farm_id=${encodeURIComponent(farm_id)}` : ""}`),
  searchLocations: (query: string) =>
    request<Array<{ place_name: string; lat: string; lon: string }>>(
      `/fields/search-locations?q=${encodeURIComponent(query)}`,
    ),
  updateFieldProfile: (payload: {
    field_name: string;
    crop_type: string;
    lat: number;
    lon: number;
    area_hectares: number;
  }, farm_id?: string) =>
    request<FieldProfile>(`/fields/profile${farm_id ? `?farm_id=${encodeURIComponent(farm_id)}` : ""}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getSensorSnapshot: (farm_id?: string) =>
    request<TelemetrySnapshot>(`/sensors/latest${farm_id ? `?farm_id=${encodeURIComponent(farm_id)}` : ""}`),
  getTelemetrySeries: (farm_id?: string, window_minutes = 240) =>
    request<{ farm_id: string; points: TelemetrySnapshot[] }>(
      `/sensors/timeseries?window_minutes=${window_minutes}${farm_id ? `&farm_id=${encodeURIComponent(farm_id)}` : ""}`,
    ),
  getDevices: (farm_id?: string) =>
    request<FarmDevice[]>(`/sensors/devices${farm_id ? `?farm_id=${encodeURIComponent(farm_id)}` : ""}`),
  runSimulationTick: () => request<{ status: string; message: string }>("/sensors/tick", { method: "POST" }),
  listFarms: () => request<FarmSummary[]>("/farms"),
  getFarm: (farm_id: string) => request<FarmProfile>(`/farms/${encodeURIComponent(farm_id)}`),
  createFarm: (payload: {
    name: string;
    crop_type: string;
    lat: number;
    lon: number;
    area_hectares: number;
    boundaries: Array<{ lat: number; lon: number }>;
  }) => request<FarmProfile>("/farms", { method: "POST", body: JSON.stringify(payload) }),
  updateFarm: (
    farm_id: string,
    payload: Partial<{
      name: string;
      crop_type: string;
      lat: number;
      lon: number;
      area_hectares: number;
      status: "optimal" | "warning" | "critical";
    }>,
  ) =>
    request<FarmProfile>(`/farms/${encodeURIComponent(farm_id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  updateFarmBoundaries: (farm_id: string, boundaries: Array<{ lat: number; lon: number }>) =>
    request<FarmProfile>(`/farms/${encodeURIComponent(farm_id)}/boundaries`, {
      method: "POST",
      body: JSON.stringify({ boundaries }),
    }),
};
