from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query

from backend.app.core.config import Settings, get_settings
from backend.app.models.schemas import SensorSnapshotResponse, TelemetrySeriesResponse
from backend.app.services.iot_simulator import IotSimulationService
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore

router = APIRouter(prefix="/sensors", tags=["sensors"])


@router.get("/latest", response_model=SensorSnapshotResponse)
def get_latest_sensors(
    farm_id: str | None = Query(default=None),
    settings: Settings = Depends(get_settings),
) -> SensorSnapshotResponse:
    farm_store = FarmStore(settings, JsonStore(settings))
    resolved_farm_id = farm_id or farm_store.get_default_farm_id() or farm_store.ensure_default_farm()
    latest = farm_store.get_latest_telemetry(resolved_farm_id)
    if not latest:
        # Start with deterministic baseline if simulator has not yet produced a sample.
        latest = farm_store.read_telemetry(resolved_farm_id)[-1] if farm_store.read_telemetry(resolved_farm_id) else None
    if not latest:
        raise HTTPException(status_code=404, detail="No telemetry available for farm")
    return SensorSnapshotResponse(
        farm_id=resolved_farm_id,
        timestamp=latest.timestamp,
        soil_moisture=latest.soil_moisture,
        humidity=latest.humidity,
        temperature_c=latest.temperature_c,
        rainfall_mm=latest.rainfall_mm,
        wind_speed=latest.wind_speed,
        irrigation_active=latest.irrigation_active,
    )


@router.get("/timeseries", response_model=TelemetrySeriesResponse)
def get_sensor_timeseries(
    farm_id: str | None = Query(default=None),
    window_minutes: int = Query(default=240, ge=30, le=2880),
    settings: Settings = Depends(get_settings),
) -> TelemetrySeriesResponse:
    farm_store = FarmStore(settings, JsonStore(settings))
    resolved_farm_id = farm_id or farm_store.get_default_farm_id() or farm_store.ensure_default_farm()
    points = farm_store.read_telemetry(resolved_farm_id)
    if not points:
        return TelemetrySeriesResponse(farm_id=resolved_farm_id, points=[])
    threshold = datetime.now(UTC) - timedelta(minutes=window_minutes)
    filtered = [point for point in points if point.timestamp.replace(tzinfo=UTC) >= threshold]
    return TelemetrySeriesResponse(farm_id=resolved_farm_id, points=filtered or points[-1:])


@router.get("/devices")
def get_devices(
    farm_id: str | None = Query(default=None),
    settings: Settings = Depends(get_settings),
) -> list[dict]:
    farm_store = FarmStore(settings, JsonStore(settings))
    resolved_farm_id = farm_id or farm_store.get_default_farm_id() or farm_store.ensure_default_farm()
    return farm_store.read_devices(resolved_farm_id)


@router.post("/tick")
async def run_manual_tick(settings: Settings = Depends(get_settings)) -> dict:
    store = JsonStore(settings)
    farm_store = FarmStore(settings, store)
    simulator = IotSimulationService(settings, farm_store)
    await simulator.tick()
    return {"status": "ok", "message": "Simulation tick completed"}
