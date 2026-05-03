from datetime import datetime

import requests

from backend.app.core.config import Settings
from backend.app.models.schemas import ForecastPoint, WeatherResponse, WeatherSnapshot


class WeatherService:
    def __init__(self, settings: Settings):
        self.settings = settings

    def get_weather(self, city: str | None, lat: float | None, lon: float | None) -> WeatherResponse:
        if city:
            params = {"q": city}
            current_raw = self._fetch("/weather", params)
            lat = current_raw["coord"]["lat"]
            lon = current_raw["coord"]["lon"]
        else:
            lat = lat if lat is not None else self.settings.default_lat
            lon = lon if lon is not None else self.settings.default_lon
            current_raw = self._fetch("/weather", {"lat": lat, "lon": lon})

        forecast_raw = self._fetch("/forecast", {"lat": lat, "lon": lon})

        current = WeatherSnapshot(
            timestamp=datetime.utcfromtimestamp(current_raw["dt"]),
            location=current_raw["name"],
            lat=lat,
            lon=lon,
            temp_c=float(current_raw["main"]["temp"]),
            humidity=int(current_raw["main"]["humidity"]),
            wind_speed=float(current_raw["wind"]["speed"]),
            rainfall_mm=float(current_raw.get("rain", {}).get("1h", 0.0)),
            condition=current_raw["weather"][0]["main"],
        )
        forecast = []
        for entry in forecast_raw.get("list", [])[:12]:
            forecast.append(
                ForecastPoint(
                    timestamp=datetime.utcfromtimestamp(entry["dt"]),
                    temp_c=float(entry["main"]["temp"]),
                    humidity=int(entry["main"]["humidity"]),
                    rainfall_mm=float(entry.get("rain", {}).get("3h", 0.0)),
                    condition=entry["weather"][0]["main"],
                )
            )

        return WeatherResponse(current=current, forecast=forecast)

    def _fetch(self, path: str, params: dict[str, str | float]) -> dict:
        query = {
            "appid": self.settings.openweathermap_api_key,
            "units": self.settings.weather_units,
            **params,
        }
        response = requests.get(
            f"{self.settings.openweathermap_base_url}{path}", params=query, timeout=15
        )
        response.raise_for_status()
        return response.json()
