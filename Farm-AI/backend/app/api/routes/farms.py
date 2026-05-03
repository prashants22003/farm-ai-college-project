from fastapi import APIRouter, Depends, HTTPException

from backend.app.core.config import Settings, get_settings
from backend.app.models.schemas import FarmBoundaryUpdate, FarmCreate, FarmProfile, FarmSummary, FarmUpdate
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore

router = APIRouter(prefix="/farms", tags=["farms"])


def _farm_store(settings: Settings) -> FarmStore:
    return FarmStore(settings, JsonStore(settings))


@router.get("", response_model=list[FarmSummary])
def list_farms(settings: Settings = Depends(get_settings)) -> list[FarmSummary]:
    return _farm_store(settings).list_farm_summaries()


@router.post("", response_model=FarmProfile)
def create_farm(payload: FarmCreate, settings: Settings = Depends(get_settings)) -> FarmProfile:
    return _farm_store(settings).create_farm(payload)


@router.get("/{farm_id}", response_model=FarmProfile)
def get_farm(farm_id: str, settings: Settings = Depends(get_settings)) -> FarmProfile:
    farm = _farm_store(settings).get_farm(farm_id)
    if not farm:
        raise HTTPException(status_code=404, detail="Farm not found")
    return farm


@router.patch("/{farm_id}", response_model=FarmProfile)
def update_farm(farm_id: str, payload: FarmUpdate, settings: Settings = Depends(get_settings)) -> FarmProfile:
    updated = _farm_store(settings).update_farm(farm_id, payload)
    if not updated:
        raise HTTPException(status_code=404, detail="Farm not found")
    return updated


@router.post("/{farm_id}/boundaries", response_model=FarmProfile)
def update_boundaries(
    farm_id: str, payload: FarmBoundaryUpdate, settings: Settings = Depends(get_settings)
) -> FarmProfile:
    updated = _farm_store(settings).update_farm_boundaries(farm_id, payload.boundaries)
    if not updated:
        raise HTTPException(status_code=404, detail="Farm not found")
    return updated
