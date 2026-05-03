from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Farmageddon AI API"
    app_env: str = "dev"
    app_version: str = "1.0.0"
    api_prefix: str = "/api/v1"
    cors_origins: str = "http://localhost:3000"

    openweathermap_api_key: str = ""
    openweathermap_base_url: str = "https://api.openweathermap.org/data/2.5"
    weather_units: str = "metric"
    default_lat: float = 17.385
    default_lon: float = 78.4867

    chatbot_mode: str = "mock"
    llm_provider: str = ""
    llm_api_key: str = ""
    gemini_api_key: str = Field(default="", validation_alias="GEMINI_API_KEY")
    genius_api_key: str = Field(default="", validation_alias="GENIUS_API_KEY")
    gemini_model: str = "gemini-1.5-flash"
    mapbox_access_token: str = Field(default="", validation_alias="MAPBOX_ACCESS_TOKEN")
    mapbox_open_token: str = Field(default="", validation_alias="MAPBOX_OPEN_TOKEN")

    data_dir: str = "backend/data"
    backup_on_write: bool = True
    backup_max_files: int = 50

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def data_path(self) -> Path:
        return Path(self.data_dir)

    @property
    def parsed_cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def resolved_gemini_api_key(self) -> str:
        # Keep backward compatibility with legacy variable name.
        return self.gemini_api_key or self.genius_api_key or self.llm_api_key

    @property
    def resolved_mapbox_token(self) -> str:
        return self.mapbox_access_token or self.mapbox_open_token


@lru_cache
def get_settings() -> Settings:
    return Settings()
