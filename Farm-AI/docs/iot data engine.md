
---

# 📄 **PRD 2: IoT Mock Data Engine (Refactored)**

```md
# IoT Mock Data Engine – Product Requirements Document (PRD)

## 1. Product Overview

The IoT Mock Data Engine simulates realistic environmental and soil data in the absence of physical sensors.

It acts as the **data heartbeat** of the FarmGideon platform.

---

## 2. Architecture

### Execution Options

- Standalone Python script OR
- FastAPI background task (async)

### Frequency

- Configurable:
  - Real-time: every 5 minutes
  - Historical: hourly batches

---

## 3. System Flow

Simulation Engine → JSON File → FastAPI → Frontend

---

## 4. Core Simulation Principles

### ❌ NOT ALLOWED
- Random number generation (`random.randint`)

### ✅ REQUIRED
- Deterministic modeling
- Mathematical functions (sinusoidal patterns)
- State-based transitions

---

## 5. Metrics to Simulate

---

### A. Temperature (°C)

- Sinusoidal curve
- Peak: ~2 PM
- Lowest: ~3 AM

Uses:
```python
temp = base + amplitude * sin(hour)