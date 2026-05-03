

# Product Requirements Document (PRD): FarmGideon AI
**Version:** 2.0 (The Overhaul)
**Focus:** Aesthetics, Data-Driven Decisions, AI-First Interface

## 1. Product Vision
FarmGideon AI is the "Smart Command Center" for the modern farmer. It transforms raw environmental data into actionable, visual, and human-like advice, powered by Google's Gemini API, presented in an interface that feels like a futuristic farm management dashboard.

---

## 2. Aesthetic Design Guidelines (The "Funky" Factor)
To move away from the "shitty" (generic) look, apply these **"Modern Earth"** design rules:

* **Color Palette:**
    * **Primary:** Deep Forest Green (`#1B4332`) for authority.
    * **Accent:** Sunset Orange (`#FF9F1C`) for alerts and AI actions.
    * **Background:** Off-white/Cream (`#F8F9FA`) to reduce eye strain, combined with semi-transparent "Glassmorphism" cards (`rgba(255, 255, 255, 0.7)`).
* **Typography:** Use a clean, geometric font like *Inter* or *Plus Jakarta Sans*. Use large, bold numbers for data points (e.g., "27.7°C") to give it a "dashboard" feel.
* **Micro-interactions:**
    * **Cards:** Use `border-radius: 24px` for everything. Apply subtle `backdrop-filter: blur(10px)` to cards.
    * **Transitions:** Use Framer Motion (for Next.js) for staggered entry animations when dashboard widgets load.
* **Data Visualization:** Replace raw tables with vibrant SVG charts (use `Recharts` or `Nivo`). Use heatmaps for crop health rather than lists.

---

## 3. Revised Feature Set (Next.js + FastAPI + Gemini API)

### A. The "Command Center" Dashboard
* **Widgets:** Instead of just text, use "Insight Cards."
    * *The "Gideon" Card:* A persistent AI-summary box.
    * *Climate Widget:* Real-time dial-style gauges for Temperature/Humidity.
* **AI Integration:** Use Gemini to parse the day's data and write a one-sentence "Status Report" (e.g., *"The crops are thirsty, Gideon. I recommend irrigation before 2 PM."*).

### B. Map & Planning
* **Visuals:** Use `react-map-gl` (Mapbox) to create a dark-themed or satellite-view map instead of the default open-street-map look.
* **Interaction:** When a user draws a polygon, show the calculated area in a floating, styled badge at the bottom of the map.

### C. The "Gideon" Assistant (Gemini API Driven)
* **Context-Aware:** The assistant should have access to the *entire* dashboard state.
* **Implementation:** When the user asks a question, send the current dashboard JSON payload + the user's prompt to Gemini.
    * *Prompt Pattern:* `System: You are Gideon, a farming expert. Current sensor data: {data}. Answer the user's query: {query}. Keep answers short, witty, and actionable.`

---

## 4. Technical Architecture
* **Frontend (Next.js):** Utilize **TailwindCSS** for rapid styling. Use **Lucide React** for consistent, modern iconography (get rid of default browser icons).
* **Backend (FastAPI):**
    * `POST /api/chat`: Send user prompt + system context to `gemini-pro`.
    * `GET /api/sensors/latest`: Return mocked IoT data in a clean format.
* **AI Integration (Gemini):**
    * **Decision Engine:** Use Gemini to evaluate the "Input Conditions" form. Instead of just returning "Irrigate," have it explain the *why* (e.g., *"Irrigation recommended: High evapotranspiration rate expected."*)

### Multi-Farm V1 Addendum
* Single-user prototype with **multiple farms** under one workspace.
* Every entity carries `farm_id` for scoping recommendations, records, weather, sensors, and chat context.
* Storage model is file-per-farm:
  * `backend/data/farms/index.json`
  * `backend/data/farms/<farm_id>/profile.json`
  * `backend/data/farms/<farm_id>/telemetry.json`
  * `backend/data/farms/<farm_id>/devices.json`
  * `backend/data/farms/<farm_id>/events.json`
* Deterministic IoT simulator runs every **2 minutes** with formula-based outputs (no free random sampling).
* Device states default to `working`; UI for manual state simulation is deferred to a future page.
* Chat supports `farm_scope` and should ask for clarification when farm intent is ambiguous.

---

## 5. Implementation Roadmap (The "Funky" Sprint)

| Phase | Task | Design Focus |
| :--- | :--- | :--- |
| **Phase 1** | **Theme Overhaul** | Implement Tailwind + New Color Palette + Glassmorphism. |
| **Phase 2** | **Gemini Assistant** | Swap the basic chat for a "Gideon" persona (Gemini API). |
| **Phase 3** | **Data Visualization** | Replace lists/tables with interactive charts (Recharts). |
| **Phase 4** | **Map Modernization** | Switch from standard tiles to satellite/custom dark map tiles. |

---

## 6. Prompt Engineering for "Gideon" (Gemini)
To make the AI feel "funky" and helpful, use this system prompt structure in your FastAPI backend:

```python
system_instruction = """
You are FarmGideon AI, a savvy, modern, and slightly witty agricultural expert. 
Your goal is to optimize farm output with minimal input. 
When the user asks for advice based on data:
1. Be concise.
2. If irrigation is needed, specify the 'Why' using the provided environmental data.
3. Keep the tone professional but warm, like a seasoned farm consultant.
4. If the data suggests a risk, highlight it clearly in bold.
"""
```

### Next Steps for you:
1.  **Select a UI Kit:** If you want "funky/aesthetic" quickly, look at [shadcn/ui](https://ui.shadcn.com/). It is the standard for modern Next.js projects and includes "cards" and "gauges" out of the box.
2.  **Visual Overhaul:** Pick one page (Dashboard) and rebuild it using the "Glassmorphism" and "Large Numbers" approach. Once that looks good, the rest will be easy to template.

