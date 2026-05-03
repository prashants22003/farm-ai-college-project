from __future__ import annotations

import asyncio
import math
from datetime import UTC, datetime

from backend.app.core.config import Settings
from backend.app.models.schemas import TelemetrySnapshot
from backend.app.storage.farm_store import FarmStore


class IotSimulationService:
    """Deterministic farm telemetry simulator."""

    def __init__(self, settings: Settings, farm_store: FarmStore):
        self.settings = settings
        self.farm_store = farm_store
        self._running = False
        self._task: asyncio.Task | None = None

    async def start(self, interval_seconds: int = 120) -> None:
        if self._running:
            return
        self._running = True
        await self.tick()

        async def _run() -> None:
            while self._running:
                await asyncio.sleep(interval_seconds)
                await self.tick()

        self._task = asyncio.create_task(_run())

    async def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None

    async def tick(self) -> None:
        now = datetime.now(UTC).replace(second=0, microsecond=0)
        farms = self.farm_store.list_farms()
        for farm in farms:
            snapshot = self._simulate_for_farm(farm.farm_id, farm.lat, farm.lon, now)
            self.farm_store.append_telemetry(farm.farm_id, snapshot)
            self.farm_store.append_event(
                farm.farm_id,
                {
                    "timestamp": now.isoformat(),
                    "type": "iot_tick",
                    "payload": snapshot.model_dump(mode="json"),
                },
            )
            self._refresh_device_heartbeats(farm.farm_id, now)

    def _simulate_for_farm(self, farm_id: str, lat: float, lon: float, now: datetime) -> TelemetrySnapshot:
        minute_bucket = (now.minute // 2) * 2
        hour = now.hour + (minute_bucket / 60.0)
        day_angle = ((hour - 3.0) / 24.0) * 2 * math.pi

        lat_factor = (abs(lat) % 45) / 45.0
        lon_factor = ((abs(lon) % 180) / 180.0) - 0.5

        temperature = 24.0 + (8.5 + 2.0 * lat_factor) * math.sin(day_angle) + (lon_factor * 1.3)
        humidity = 58.0 - 12.0 * math.sin(day_angle) + (lat_factor * 6.0)
        rainfall = max(0.0, 2.2 * (math.sin(day_angle - 1.0) + 0.18 * math.cos(day_angle * 3)))

        moisture_base = 56.0 + (lat_factor * 5.0) - (temperature - 28.0) * 0.7
        moisture_wave = 6.0 * math.cos(day_angle - 0.6)
        soil_moisture = moisture_base + moisture_wave - rainfall * 0.5
        irrigation_active = soil_moisture < 34.0
        if irrigation_active:
            soil_moisture += 8.0

        wind_speed = 2.2 + 1.6 * abs(math.sin(day_angle + 0.9))

        return TelemetrySnapshot(
            farm_id=farm_id,
            timestamp=now,
            soil_moisture=max(5.0, min(95.0, round(soil_moisture, 2))),
            humidity=max(15.0, min(99.0, round(humidity, 2))),
            temperature_c=max(-5.0, min(52.0, round(temperature, 2))),
            rainfall_mm=round(rainfall, 2),
            wind_speed=round(wind_speed, 2),
            irrigation_active=irrigation_active,
        )

    def _refresh_device_heartbeats(self, farm_id: str, now: datetime) -> None:
        devices = self.farm_store.read_devices(farm_id)
        for device in devices:
            if device.get("status") not in {"working", "degraded", "offline"}:
                device["status"] = "working"
            if "battery_pct" not in device:
                device["battery_pct"] = 100
            device["last_seen"] = now.isoformat()
        self.farm_store.write_devices(farm_id, devices)
