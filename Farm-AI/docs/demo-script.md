# FarmGideon AI Multi-Farm Demo Script (6-9 minutes)

## 1) Opening (30-45 sec)

- Introduce problem: fragmented decisions across multiple fields.
- Position FarmGideon AI as a unified multi-farm command center.
- Mention stack briefly: Next.js + FastAPI + deterministic IoT engine + OpenWeather + per-farm JSON storage.

## 2) Dashboard Overview (45 sec)

- Show the main dashboard and module navigation.
- Highlight active farm switching and farm-specific telemetry context.

## 3) Multi-Farm Flow (1.5 min)

- Open `Map & Planning`.
- Register a new farm with location + boundary points.
- Show active farm auto-switch in sidebar and header context.

## 4) Weather Module (1.5 min)

- Open `Weather`.
- Fetch weather for active farm location.
- Search a city as override and compare.
- Explain live values and forecast chart.
- Mention farm-scoped weather + append-only logging.

## 5) Irrigation AI Module (2 min)

- Open `Irrigation AI`.
- Load live sensor defaults for selected farm.
- Show recommendation action, pest risk, confidence, explanation, and score chart.
- Run one-click demo scenario to show different behavior.

## 6) Crop Records (1 min)

- Add a crop activity record.
- Show farm-specific records and totals update.

## 7) Chatbot (1 min)

- Open chat page and ask:
  - irrigation question for a specific farm
  - intentionally ambiguous farm question
- Show disambiguation behavior and resolved farm context.
- Explain that Gemini mode can be switched on with keys.

## 8) Closing (30 sec)

- Recap: multi-farm context, deterministic 2-minute telemetry, weather-aware recommendations, and farm-aware assistant.
- Mention next step: manual device simulation page and database migration in V2.
