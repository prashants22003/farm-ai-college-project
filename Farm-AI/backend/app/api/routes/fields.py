from datetime import datetime

import requests
from fastapi import APIRouter, Depends, Query

from backend.app.core.config import Settings, get_settings
from backend.app.models.schemas import FarmCreate, FieldProfile, FieldProfileUpdate
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore

router = APIRouter(prefix="/fields", tags=["fields"])


@router.get("/profile", response_model=FieldProfile)
def get_field_profile(
    farm_id: str | None = Query(default=None),
    settings: Settings = Depends(get_settings),
) -> FieldProfile:
    store = JsonStore(settings)
    farm_store = FarmStore(settings, store)
    resolved_farm_id = farm_id or farm_store.get_default_farm_id() or farm_store.ensure_default_farm()
    farm = farm_store.get_farm(resolved_farm_id)
    if not farm:
        resolved_farm_id = farm_store.ensure_default_farm()
        farm = farm_store.get_farm(resolved_farm_id)
    assert farm is not None
    return FieldProfile(
        schema_version=1,
        field_name=farm.name,
        crop_type=farm.crop_type,
        lat=farm.lat,
        lon=farm.lon,
        area_hectares=farm.area_hectares,
        updated_at=farm.updated_at,
        farm_id=farm.farm_id,
    )


@router.post("/profile", response_model=FieldProfile)
def update_field_profile(
    payload: FieldProfileUpdate,
    farm_id: str | None = Query(default=None),
    settings: Settings = Depends(get_settings),
) -> FieldProfile:
    store = JsonStore(settings)
    farm_store = FarmStore(settings, store)
    resolved_farm_id = farm_id or farm_store.get_default_farm_id() or farm_store.ensure_default_farm()
    existing = farm_store.get_farm(resolved_farm_id)
    now = datetime.utcnow()

    if existing:
        updated = existing.model_copy(
            update={
                "name": payload.field_name,
                "crop_type": payload.crop_type,
                "lat": payload.lat,
                "lon": payload.lon,
                "area_hectares": payload.area_hectares,
                "updated_at": now,
            }
        )
        farm_store.write_farm_profile(updated)
        farm = updated
    else:
        farm = farm_store.create_farm(
            FarmCreate(
                name=payload.field_name,
                crop_type=payload.crop_type,
                lat=payload.lat,
                lon=payload.lon,
                area_hectares=payload.area_hectares,
                boundaries=[],
            )
        )

    profile = FieldProfile(
        schema_version=1,
        field_name=farm.name,
        crop_type=farm.crop_type,
        lat=farm.lat,
        lon=farm.lon,
        area_hectares=farm.area_hectares,
        updated_at=farm.updated_at,
        farm_id=farm.farm_id,
    )
    # Keep legacy single-field file updated for backward compatibility.
    store.write(
        "farm_profile.json",
        {
            "schema_version": profile.schema_version,
            "field_name": profile.field_name,
            "crop_type": profile.crop_type,
            "lat": profile.lat,
            "lon": profile.lon,
            "area_hectares": profile.area_hectares,
            "updated_at": profile.updated_at.isoformat(),
        },
    )
    return profile


@router.get("/search-locations")
def search_locations(
    q: str = Query(..., min_length=2),
) -> list[dict]:
    response = requests.get(
        "https://nominatim.openstreetmap.org/search",
        params={"format": "json", "q": q, "limit": 6},
        headers={"User-Agent": "FarmGideonAI/1.0 (location-search)"},
        timeout=12,
    )
    response.raise_for_status()
    rows = response.json()
    return [
        {
            "place_name": row.get("display_name", ""),
            "lat": row.get("lat"),
            "lon": row.get("lon"),
        }
        for row in rows
    ]
