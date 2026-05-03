from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.routes import chat, farms, fields, health, recommendations, records, sensors, weather
from backend.app.core.config import get_settings
from backend.app.services.iot_simulator import IotSimulationService
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore

settings = get_settings()
app = FastAPI(title=settings.app_name, version=settings.app_version)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.parsed_cors_origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix=settings.api_prefix)
app.include_router(weather.router, prefix=settings.api_prefix)
app.include_router(recommendations.router, prefix=settings.api_prefix)
app.include_router(records.router, prefix=settings.api_prefix)
app.include_router(chat.router, prefix=settings.api_prefix)
app.include_router(fields.router, prefix=settings.api_prefix)
app.include_router(sensors.router, prefix=settings.api_prefix)
app.include_router(farms.router, prefix=settings.api_prefix)

store = JsonStore(settings)
farm_store = FarmStore(settings, store)
store.ensure_file(
    "farm_profile.json",
    {
        "schema_version": 1,
        "field_name": "Primary Field",
        "crop_type": "Paddy",
        "lat": settings.default_lat,
        "lon": settings.default_lon,
        "area_hectares": 1.0,
        "updated_at": "2026-01-01T00:00:00",
    },
)
store.ensure_file("crop_records.json", [])
store.ensure_file("irrigation_logs.json", [])
store.ensure_file("weather_logs.json", [])
store.ensure_file("chat_sessions.json", {})
store.ensure_file("chat_session_meta.json", {})
store.ensure_file("model_metadata.json", {"model_name": "rule_engine_v1", "type": "deterministic"})
store.ensure_file("demo_scenarios.json", [])

simulator = IotSimulationService(settings, farm_store)
farm_store.ensure_default_farm()


@app.on_event("startup")
async def _startup() -> None:
    await simulator.start(interval_seconds=120)


@app.on_event("shutdown")
async def _shutdown() -> None:
    await simulator.stop()
