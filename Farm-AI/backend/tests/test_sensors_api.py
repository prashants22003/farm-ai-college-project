import tempfile
import unittest
import asyncio

from backend.app.core.config import Settings
from backend.app.services.iot_simulator import IotSimulationService
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore


class SensorsApiTests(unittest.TestCase):
    def test_simulator_tick_creates_snapshot(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            settings = Settings(data_dir=temp_dir)

            store = JsonStore(settings)
            farm_store = FarmStore(settings, store)
            farm_id = farm_store.ensure_default_farm()
            simulator = IotSimulationService(settings, farm_store)

            self.assertIsNone(farm_store.get_latest_telemetry(farm_id))
            asyncio.run(simulator.tick())
            latest = farm_store.get_latest_telemetry(farm_id)
            self.assertIsNotNone(latest)
            assert latest is not None
            self.assertEqual(latest.farm_id, farm_id)
            self.assertGreaterEqual(latest.soil_moisture, 0)


if __name__ == "__main__":
    unittest.main()
