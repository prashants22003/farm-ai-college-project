from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.app.core.config import Settings, get_settings
from backend.app.models.schemas import RecommendationInput, RecommendationResponse
from backend.app.services.gemini_service import GeminiService
from backend.app.services.recommendation_engine import RecommendationEngine
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


@router.post("", response_model=RecommendationResponse)
def get_recommendation(
    payload: RecommendationInput,
    settings: Settings = Depends(get_settings),
) -> RecommendationResponse:
    store = JsonStore(settings)
    farm_store = FarmStore(settings, store)
    farm_id = payload.farm_id or farm_store.get_default_farm_id() or farm_store.ensure_default_farm()
    telemetry = farm_store.get_latest_telemetry(farm_id)

    if payload.soil_moisture is None or payload.humidity is None or payload.temperature_c is None or payload.rainfall_mm is None:
        if not telemetry:
            raise HTTPException(
                status_code=400,
                detail="No telemetry available. Provide explicit recommendation input fields or wait for simulator tick.",
            )
        payload = payload.model_copy(
            update={
                "soil_moisture": payload.soil_moisture if payload.soil_moisture is not None else telemetry.soil_moisture,
                "humidity": payload.humidity if payload.humidity is not None else telemetry.humidity,
                "temperature_c": payload.temperature_c if payload.temperature_c is not None else telemetry.temperature_c,
                "rainfall_mm": payload.rainfall_mm if payload.rainfall_mm is not None else telemetry.rainfall_mm,
            }
        )

    if payload.crop_type == "generic":
        farm = farm_store.get_farm(farm_id)
        if farm:
            payload = payload.model_copy(update={"crop_type": farm.crop_type})

    engine = RecommendationEngine(GeminiService(settings))
    response = engine.evaluate(payload)
    store.append(
        "irrigation_logs.json",
        {
            "timestamp": datetime.utcnow().isoformat(),
            "farm_id": farm_id,
            "input": payload.model_dump(),
            "output": response.model_dump(mode="json"),
        },
        default_data=[],
    )
    farm_store.append_event(
        farm_id,
        {
            "timestamp": datetime.utcnow().isoformat(),
            "type": "recommendation",
            "payload": {"input": payload.model_dump(), "output": response.model_dump(mode="json")},
        },
    )
    return response
