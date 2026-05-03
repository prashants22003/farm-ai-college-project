from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    app: str
    version: str
    env: str


class FarmBoundaryPoint(BaseModel):
    lat: float
    lon: float


class FarmDeviceStatus(BaseModel):
    device_id: str
    device_type: Literal["soil_probe", "weather_node", "flow_meter", "gateway"] = "soil_probe"
    status: Literal["working", "degraded", "offline"] = "working"
    battery_pct: float = Field(default=100.0, ge=0, le=100)
    last_seen: datetime
    notes: str = ""


class FarmProfile(BaseModel):
    farm_id: str
    name: str
    crop_type: str = "Paddy"
    lat: float
    lon: float
    area_hectares: float = Field(default=1.0, gt=0)
    boundaries: list[FarmBoundaryPoint] = []
    status: Literal["optimal", "warning", "critical"] = "optimal"
    created_at: datetime
    updated_at: datetime


class FarmSummary(BaseModel):
    farm_id: str
    name: str
    crop_type: str
    status: Literal["optimal", "warning", "critical"]
    lat: float
    lon: float
    area_hectares: float
    latest_moisture: float | None = None
    latest_temperature_c: float | None = None
    latest_updated_at: datetime | None = None


class FarmCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    crop_type: str = "Paddy"
    lat: float
    lon: float
    area_hectares: float = Field(default=1.0, gt=0)
    boundaries: list[FarmBoundaryPoint] = []


class FarmUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=80)
    crop_type: str | None = None
    lat: float | None = None
    lon: float | None = None
    area_hectares: float | None = Field(default=None, gt=0)
    status: Literal["optimal", "warning", "critical"] | None = None


class FarmBoundaryUpdate(BaseModel):
    boundaries: list[FarmBoundaryPoint] = Field(default_factory=list, min_length=3)


class TelemetrySnapshot(BaseModel):
    farm_id: str
    timestamp: datetime
    soil_moisture: float = Field(..., ge=0, le=100)
    humidity: float = Field(..., ge=0, le=100)
    temperature_c: float = Field(..., ge=-10, le=70)
    rainfall_mm: float = Field(..., ge=0, le=500)
    wind_speed: float = Field(default=0.0, ge=0, le=150)
    irrigation_active: bool = False


class TelemetrySeriesResponse(BaseModel):
    farm_id: str
    points: list[TelemetrySnapshot]


class WeatherRequest(BaseModel):
    farm_id: str | None = None
    lat: float | None = None
    lon: float | None = None
    city: str | None = None


class WeatherSnapshot(BaseModel):
    timestamp: datetime
    location: str
    lat: float
    lon: float
    temp_c: float
    humidity: int
    wind_speed: float
    rainfall_mm: float = 0.0
    condition: str


class ForecastPoint(BaseModel):
    timestamp: datetime
    temp_c: float
    humidity: int
    rainfall_mm: float = 0.0
    condition: str


class WeatherResponse(BaseModel):
    current: WeatherSnapshot
    forecast: list[ForecastPoint]


class RecommendationInput(BaseModel):
    farm_id: str | None = None
    soil_moisture: float | None = Field(default=None, ge=0, le=100)
    humidity: float | None = Field(default=None, ge=0, le=100)
    temperature_c: float | None = Field(default=None, ge=-10, le=70)
    rainfall_mm: float | None = Field(default=None, ge=0, le=500)
    crop_type: str = "generic"


class RecommendationResponse(BaseModel):
    irrigation_action: Literal["Irrigate Now", "Delay Irrigation", "Reduce Flow"]
    pest_risk: Literal["Low", "Medium", "High"]
    confidence: float = Field(..., ge=0, le=1)
    explanation: str
    score_breakdown: dict[str, float]
    ai_rationale: str | None = None


class CropRecord(BaseModel):
    id: str
    farm_id: str
    timestamp: datetime
    crop_name: str
    stage: str
    water_used_liters: float = 0
    fertilizer_kg: float = 0
    note: str = ""


class CropRecordCreate(BaseModel):
    farm_id: str | None = None
    crop_name: str
    stage: str
    water_used_liters: float = 0
    fertilizer_kg: float = 0
    note: str = ""


class ChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str
    timestamp: datetime


class ChatRequest(BaseModel):
    session_id: str
    message: str
    page: str | None = None
    page_context: dict[str, Any] | None = None
    farm_id: str | None = None
    farm_scope: Literal["auto", "single", "global"] = "auto"


class ChatResponse(BaseModel):
    session_id: str
    mode: Literal["mock", "llm-disabled", "gemini"]
    reply: str
    suggestions: list[str]
    context_used: dict[str, Any] | None = None
    resolved_farm_id: str | None = None
    needs_farm_clarification: bool = False
    candidate_farms: list[str] = []


class FieldProfile(BaseModel):
    schema_version: int = 1
    field_name: str = "Primary Field"
    crop_type: str = "Paddy"
    lat: float
    lon: float
    area_hectares: float = Field(default=1.0, gt=0)
    updated_at: datetime
    farm_id: str | None = None


class FieldProfileUpdate(BaseModel):
    field_name: str = "Primary Field"
    crop_type: str = "Paddy"
    lat: float
    lon: float
    area_hectares: float = Field(default=1.0, gt=0)


class SensorSnapshotResponse(BaseModel):
    farm_id: str
    timestamp: datetime
    soil_moisture: float
    humidity: float
    temperature_c: float
    rainfall_mm: float
    wind_speed: float = 0.0
    irrigation_active: bool = False
