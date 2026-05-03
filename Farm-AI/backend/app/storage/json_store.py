import json
from datetime import datetime
from pathlib import Path
from typing import Any

from backend.app.core.config import Settings


class JsonStore:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.data_dir = settings.data_path
        self.backups_dir = self.data_dir / "backups"
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.backups_dir.mkdir(parents=True, exist_ok=True)

    def ensure_file(self, relative_path: str, default_data: Any) -> Path:
        path = self.data_dir / relative_path
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists():
            self.atomic_write(path, default_data, backup=False)
        return path

    def read(self, relative_path: str, default_data: Any) -> Any:
        path = self.ensure_file(relative_path, default_data)
        with path.open("r", encoding="utf-8") as file:
            return json.load(file)

    def write(self, relative_path: str, data: Any) -> Any:
        path = self.ensure_file(relative_path, data)
        self.atomic_write(path, data, backup=self.settings.backup_on_write)
        return data

    def append(self, relative_path: str, item: Any, default_data: Any) -> Any:
        data = self.read(relative_path, default_data)
        if not isinstance(data, list):
            raise ValueError(f"{relative_path} must contain a JSON array")
        data.append(item)
        self.write(relative_path, data)
        return item

    def atomic_write(self, path: Path, data: Any, backup: bool) -> None:
        if backup and path.exists():
            timestamp = datetime.utcnow().strftime("%Y%m%dT%H%M%S")
            backup_path = self.backups_dir / f"{path.stem}_{timestamp}.json"
            backup_path.write_text(path.read_text(encoding="utf-8"), encoding="utf-8")
            self._trim_backups(path.stem)

        temp_path = path.with_suffix(path.suffix + ".tmp")
        with temp_path.open("w", encoding="utf-8") as file:
            json.dump(data, file, indent=2, default=str)
        temp_path.replace(path)

    def _trim_backups(self, stem: str) -> None:
        backups = sorted(self.backups_dir.glob(f"{stem}_*.json"))
        excess = len(backups) - self.settings.backup_max_files
        for file_path in backups[: max(0, excess)]:
            file_path.unlink(missing_ok=True)
