from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Any
from uuid import uuid4

from backend.app.core.config import Settings
from backend.app.models.schemas import (
    FarmBoundaryPoint,
    FarmCreate,
    FarmProfile,
    FarmSummary,
    FarmUpdate,
    TelemetrySnapshot,
)
from backend.app.storage.json_store import JsonStore


class FarmStore:
    """Farm-aware storage facade over JsonStore."""

    def __init__(self, settings: Settings, store: JsonStore):
        self.settings = settings
        self.store = store
        self.index_path = "farms/index.json"
        self.store.ensure_file(self.index_path, {"active_farm_id": None, "farm_ids": []})
        self._migrate_legacy_profile()

    def list_farms(self) -> list[FarmProfile]:
        index = self._read_index()
        farms: list[FarmProfile] = []
        for farm_id in index["farm_ids"]:
            profile = self.get_farm(farm_id)
            if profile:
                farms.append(profile)
        return farms

    def list_farm_summaries(self) -> list[FarmSummary]:
        summaries: list[FarmSummary] = []
        for farm in self.list_farms():
            latest = self.get_latest_telemetry(farm.farm_id)
            summaries.append(
                FarmSummary(
                    farm_id=farm.farm_id,
                    name=farm.name,
                    crop_type=farm.crop_type,
                    status=farm.status,
                    lat=farm.lat,
                    lon=farm.lon,
                    area_hectares=farm.area_hectares,
                    latest_moisture=latest.soil_moisture if latest else None,
                    latest_temperature_c=latest.temperature_c if latest else None,
                    latest_updated_at=latest.timestamp if latest else None,
                )
            )
        return summaries

    def get_default_farm_id(self) -> str | None:
        index = self._read_index()
        if index["active_farm_id"]:
            return index["active_farm_id"]
        if index["farm_ids"]:
            return index["farm_ids"][0]
        return None

    def ensure_default_farm(self) -> str:
        farm_id = self.get_default_farm_id()
        if farm_id:
            return farm_id
        created = self.create_farm(
            FarmCreate(
                name="Primary Field",
                crop_type="Paddy",
                lat=self.settings.default_lat,
                lon=self.settings.default_lon,
                area_hectares=1.0,
            )
        )
        return created.farm_id

    def create_farm(self, payload: FarmCreate) -> FarmProfile:
        farm_id = f"farm_{uuid4().hex[:8]}"
        now = datetime.utcnow()
        profile = FarmProfile(
            farm_id=farm_id,
            name=payload.name,
            crop_type=payload.crop_type,
            lat=payload.lat,
            lon=payload.lon,
            area_hectares=payload.area_hectares,
            boundaries=payload.boundaries,
            created_at=now,
            updated_at=now,
        )
        self.write_farm_profile(profile)
        self._bootstrap_farm_files(farm_id)

        index = self._read_index()
        index["farm_ids"].append(farm_id)
        if not index["active_farm_id"]:
            index["active_farm_id"] = farm_id
        self._write_index(index)
        return profile

    def get_farm(self, farm_id: str) -> FarmProfile | None:
        profile_path = self._farm_file(farm_id, "profile.json")
        if not profile_path.exists():
            return None
        raw = self.store.read(self._farm_relative(farm_id, "profile.json"), {})
        if not raw:
            return None
        return FarmProfile.model_validate(raw)

    def update_farm(self, farm_id: str, payload: FarmUpdate) -> FarmProfile | None:
        current = self.get_farm(farm_id)
        if not current:
            return None
        updated = current.model_copy(
            update={
                k: v
                for k, v in payload.model_dump(exclude_none=True).items()
                if k in {"name", "crop_type", "lat", "lon", "area_hectares", "status"}
            }
            | {"updated_at": datetime.utcnow()}
        )
        self.write_farm_profile(updated)
        return updated

    def update_farm_boundaries(
        self, farm_id: str, boundaries: list[FarmBoundaryPoint]
    ) -> FarmProfile | None:
        current = self.get_farm(farm_id)
        if not current:
            return None
        updated = current.model_copy(update={"boundaries": boundaries, "updated_at": datetime.utcnow()})
        self.write_farm_profile(updated)
        return updated

    def read_telemetry(self, farm_id: str) -> list[TelemetrySnapshot]:
        rows = self.store.read(self._farm_relative(farm_id, "telemetry.json"), [])
        return [TelemetrySnapshot.model_validate(row) for row in rows]

    def append_telemetry(self, farm_id: str, snapshot: TelemetrySnapshot, max_points: int = 720) -> None:
        rows = self.store.read(self._farm_relative(farm_id, "telemetry.json"), [])
        rows.append(snapshot.model_dump(mode="json"))
        if len(rows) > max_points:
            rows = rows[-max_points:]
        self.store.write(self._farm_relative(farm_id, "telemetry.json"), rows)

    def get_latest_telemetry(self, farm_id: str) -> TelemetrySnapshot | None:
        rows = self.read_telemetry(farm_id)
        if not rows:
            return None
        return rows[-1]

    def read_devices(self, farm_id: str) -> list[dict[str, Any]]:
        return self.store.read(self._farm_relative(farm_id, "devices.json"), [])

    def write_devices(self, farm_id: str, devices: list[dict[str, Any]]) -> None:
        self.store.write(self._farm_relative(farm_id, "devices.json"), devices)

    def append_event(self, farm_id: str, event: dict[str, Any]) -> None:
        self.store.append(self._farm_relative(farm_id, "events.json"), event, [])

    def write_farm_profile(self, profile: FarmProfile) -> None:
        self.store.write(self._farm_relative(profile.farm_id, "profile.json"), profile.model_dump(mode="json"))

    def _read_index(self) -> dict[str, Any]:
        data = self.store.read(self.index_path, {"active_farm_id": None, "farm_ids": []})
        farm_ids = [farm_id for farm_id in data.get("farm_ids", []) if isinstance(farm_id, str)]
        return {"active_farm_id": data.get("active_farm_id"), "farm_ids": farm_ids}

    def _write_index(self, data: dict[str, Any]) -> None:
        self.store.write(self.index_path, data)

    def _farm_relative(self, farm_id: str, filename: str) -> str:
        return f"farms/{farm_id}/{filename}"

    def _farm_file(self, farm_id: str, filename: str) -> Path:
        return self.store.data_dir / "farms" / farm_id / filename

    def _bootstrap_farm_files(self, farm_id: str) -> None:
        now = datetime.utcnow().isoformat()
        self.store.ensure_file(
            self._farm_relative(farm_id, "devices.json"),
            [
                {
                    "device_id": f"{farm_id}-soil",
                    "device_type": "soil_probe",
                    "status": "working",
                    "battery_pct": 100,
                    "last_seen": now,
                    "notes": "Primary soil probe online",
                },
                {
                    "device_id": f"{farm_id}-weather",
                    "device_type": "weather_node",
                    "status": "working",
                    "battery_pct": 100,
                    "last_seen": now,
                    "notes": "Weather node online",
                },
                {
                    "device_id": f"{farm_id}-flow",
                    "device_type": "flow_meter",
                    "status": "working",
                    "battery_pct": 100,
                    "last_seen": now,
                    "notes": "Flow meter online",
                },
                {
                    "device_id": f"{farm_id}-gateway",
                    "device_type": "gateway",
                    "status": "working",
                    "battery_pct": 100,
                    "last_seen": now,
                    "notes": "IoT gateway online",
                },
            ],
        )
        self.store.ensure_file(self._farm_relative(farm_id, "telemetry.json"), [])
        self.store.ensure_file(self._farm_relative(farm_id, "events.json"), [])

    def _migrate_legacy_profile(self) -> None:
        index = self._read_index()
        if index["farm_ids"]:
            return
        legacy = self.store.read(
            "farm_profile.json",
            {
                "field_name": "Primary Field",
                "crop_type": "Paddy",
                "lat": self.settings.default_lat,
                "lon": self.settings.default_lon,
                "area_hectares": 1.0,
            },
        )
        self.create_farm(
            FarmCreate(
                name=legacy.get("field_name") or legacy.get("name") or "Primary Field",
                crop_type=legacy.get("crop_type") or "Paddy",
                lat=legacy.get("lat") or self.settings.default_lat,
                lon=legacy.get("lon") or self.settings.default_lon,
                area_hectares=float(legacy.get("area_hectares", 1.0)),
                boundaries=[],
            )
        )
