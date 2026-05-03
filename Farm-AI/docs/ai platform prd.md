# FarmGideon AI Platform – Product Requirements Document (PRD)

## 1. Product Overview

FarmGideon is an AI-powered agricultural command center designed to manage multiple farms from a single interface. It combines geospatial visualization, simulated IoT data, and a context-aware AI assistant to deliver actionable insights.

The platform enables users to:
- Monitor farm conditions in real time
- Visualize sensor data geographically
- Receive AI-driven recommendations based on farm context

---

## 2. System Architecture Overview

### High-Level Flow

IoT Data Engine → JSON Storage → FastAPI Backend → Next.js Frontend → AI Assistant → UI

### Data Lifecycle

1. IoT Engine generates sensor data
2. Data is written to JSON files
3. FastAPI reads and serves data via APIs
4. Next.js fetches and renders data
5. AI Assistant consumes farm context and responds

---

## 3. Technical Stack

### Frontend
- Next.js (App Router)
- Tailwind CSS
- Lucide Icons

### Visualization
- Leaflet.js (react-leaflet) for maps
- Recharts for analytics

### Backend
- FastAPI (Python)

### AI Engine
- Google Gemini API

### Storage (MVP)
- JSON-based file storage

> ⚠️ Note: JSON storage is suitable for MVP but has concurrency limitations. Future migration to a database (e.g., PostgreSQL/Supabase) should be planned.

---

## 4. Core Modules

---

### A. Multi-Farm Management Module

#### Functionality
- Users can register multiple farms
- Farm boundaries selected via map (polygon)
- Switch between farms dynamically

#### State Management
- Global state: `activeFarmId`
- Changing farm must:
  - Re-render Map
  - Refresh Charts
  - Reset AI Chat context

#### Data Schema

```json
{
  "farm_id": "string",
  "name": "string",
  "boundaries": [[lat, lng]],
  "crop_type": "string",
  "status": "optimal | warning | critical"
}