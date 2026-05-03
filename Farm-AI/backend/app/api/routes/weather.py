from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from backend.app.core.config import Settings, get_settings
from backend.app.models.schemas import WeatherRequest, WeatherResponse
from backend.app.services.weather_service import WeatherService
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore

router = APIRouter(prefix="/weather", tags=["weather"])


@router.post("", response_model=WeatherResponse)
def get_weather(
    payload: WeatherRequest,
    settings: Settings = Depends(get_settings),
) -> WeatherResponse:
    if not settings.openweathermap_api_key:
        raise HTTPException(status_code=400, detail="OPENWEATHERMAP_API_KEY is missing")

    store = JsonStore(settings)
    farm_store = FarmStore(settings, store)

    target_farm = None
    if payload.farm_id:
        target_farm = farm_store.get_farm(payload.farm_id)
        if not target_farm:
            raise HTTPException(status_code=404, detail="Farm not found")
    else:
        default_farm_id = farm_store.get_default_farm_id()
        if default_farm_id:
            target_farm = farm_store.get_farm(default_farm_id)

    lat = payload.lat
    lon = payload.lon
    city = payload.city
    if city is None and lat is None and lon is None:
        if target_farm:
            lat = target_farm.lat
            lon = target_farm.lon
        else:
            lat = settings.default_lat
            lon = settings.default_lon

    service = WeatherService(settings)
    weather = service.get_weather(city, lat, lon)

    log_row = {
        "requested_at": datetime.utcnow().isoformat(),
        "request": payload.model_dump(),
        "farm_id": target_farm.farm_id if target_farm else None,
        "current": weather.current.model_dump(mode="json"),
    }
    store.append("weather_logs.json", log_row, default_data=[])
    if target_farm:
        farm_store.append_event(target_farm.farm_id, {"type": "weather_fetch", "timestamp": log_row["requested_at"], "payload": log_row})
    return weather
