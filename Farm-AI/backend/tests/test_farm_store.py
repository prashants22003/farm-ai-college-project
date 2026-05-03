import tempfile
import unittest

from backend.app.core.config import Settings
from backend.app.models.schemas import FarmCreate
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore


class FarmStoreTests(unittest.TestCase):
    def test_create_and_list_farm(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            settings = Settings(data_dir=temp_dir)
            store = JsonStore(settings)
            farm_store = FarmStore(settings, store)

            created = farm_store.create_farm(
                FarmCreate(
                    name="North Test Plot",
                    crop_type="Wheat",
                    lat=17.4,
                    lon=78.5,
                    area_hectares=2.2,
                    boundaries=[],
                )
            )
            summaries = farm_store.list_farm_summaries()

            self.assertTrue(created.farm_id.startswith("farm_"))
            self.assertGreaterEqual(len(summaries), 1)
            self.assertTrue(any(summary.farm_id == created.farm_id for summary in summaries))


if __name__ == "__main__":
    unittest.main()
