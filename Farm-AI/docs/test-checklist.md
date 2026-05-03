# FarmGideon AI Multi-Farm V1 Test Checklist

## Backend checks

- [ ] `GET /api/v1/health` returns 200 with app metadata.
- [ ] `GET /api/v1/farms` returns one or more farms with summary fields.
- [ ] `POST /api/v1/farms` creates a new farm with geometry and location.
- [ ] `PATCH /api/v1/farms/{farm_id}` updates crop/location/status values.
- [ ] `POST /api/v1/farms/{farm_id}/boundaries` updates polygon boundaries.
- [ ] `POST /api/v1/weather` supports farm-scoped weather (`farm_id`) and city override.
- [ ] `GET /api/v1/sensors/latest?farm_id=...` returns latest farm telemetry.
- [ ] `GET /api/v1/sensors/timeseries?farm_id=...&window_minutes=...` returns series points.
- [ ] `GET /api/v1/sensors/devices?farm_id=...` returns per-farm device states.
- [ ] `POST /api/v1/sensors/tick` writes deterministic simulator snapshot.
- [ ] `POST /api/v1/recommendations` supports explicit input and farm-derived defaults.
- [ ] `GET /api/v1/records/crops?farm_id=...` returns records scoped to active farm.
- [ ] `POST /api/v1/records/crops` persists farm-scoped record.
- [ ] `POST /api/v1/chat` returns assistant reply with `resolved_farm_id` and clarification fields.

## Frontend checks

- [ ] Dashboard renders active farm context, weather, recommendation, and telemetry cards.
- [ ] Farm list in sidebar switches active farm context without reload.
- [ ] Map page can register a new farm and auto-switch context.
- [ ] Weather page fetches by active farm and by city override.
- [ ] Irrigation page can use sensor defaults and submit farm-aware recommendations.
- [ ] Crop records page reads/writes data for the selected farm.
- [ ] Demo scenarios execute against selected farm context.
- [ ] Chat widget and chat page include farm-aware context metadata.

## Data persistence checks

- [ ] `backend/data/farms/index.json` tracks farm IDs and active farm defaults.
- [ ] `backend/data/farms/<farm_id>/profile.json` stores farm identity and geometry.
- [ ] `backend/data/farms/<farm_id>/telemetry.json` receives 2-minute deterministic snapshots.
- [ ] `backend/data/farms/<farm_id>/devices.json` persists device states (default `working`).
- [ ] `backend/data/farms/<farm_id>/events.json` captures weather/recommendation/chat/audit events.
- [ ] `backend/data/weather_logs.json` appends on weather fetch.
- [ ] `backend/data/crop_records.json` appends on crop record creation with `farm_id`.
- [ ] `backend/data/chat_sessions.json` stores messages per session.
- [ ] `backend/data/backups/` gets timestamped snapshots on writes.

## Build and lint checks

- [ ] `frontend npm run lint` passes.
- [ ] `frontend npm run build` passes.
- [ ] `python -m compileall backend/app` passes.
- [ ] `python -m unittest discover -s backend/tests` passes.
