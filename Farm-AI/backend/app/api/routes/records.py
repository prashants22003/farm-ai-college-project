import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Query

from backend.app.core.config import Settings, get_settings
from backend.app.models.schemas import CropRecord, CropRecordCreate
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore

router = APIRouter(prefix="/records", tags=["records"])


@router.get("/crops", response_model=list[CropRecord])
def list_crop_records(
    farm_id: str | None = Query(default=None),
    settings: Settings = Depends(get_settings),
) -> list[CropRecord]:
    store = JsonStore(settings)
    farm_store = FarmStore(settings, store)
    resolved_farm_id = farm_id or farm_store.get_default_farm_id() or farm_store.ensure_default_farm()
    rows = store.read("crop_records.json", default_data=[])
    return [CropRecord.model_validate(row) for row in rows if row.get("farm_id") == resolved_farm_id]


@router.post("/crops", response_model=CropRecord)
def create_crop_record(
    payload: CropRecordCreate,
    settings: Settings = Depends(get_settings),
) -> CropRecord:
    store = JsonStore(settings)
    farm_store = FarmStore(settings, store)
    resolved_farm_id = payload.farm_id or farm_store.get_default_farm_id() or farm_store.ensure_default_farm()
    record = CropRecord(
        id=str(uuid.uuid4()),
        farm_id=resolved_farm_id,
        timestamp=datetime.utcnow(),
        crop_name=payload.crop_name,
        stage=payload.stage,
        water_used_liters=payload.water_used_liters,
        fertilizer_kg=payload.fertilizer_kg,
        note=payload.note,
    )
    store.append("crop_records.json", record.model_dump(mode="json"), default_data=[])
    farm_store.append_event(
        resolved_farm_id,
        {
            "timestamp": datetime.utcnow().isoformat(),
            "type": "crop_record",
            "payload": record.model_dump(mode="json"),
        },
    )
    return record
