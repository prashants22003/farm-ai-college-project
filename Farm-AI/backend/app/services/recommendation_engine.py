from backend.app.models.schemas import RecommendationInput, RecommendationResponse
from backend.app.services.gemini_service import GeminiService


class RecommendationEngine:
    def __init__(self, gemini: GeminiService | None = None):
        self.gemini = gemini

    def evaluate(self, payload: RecommendationInput) -> RecommendationResponse:
        if (
            payload.soil_moisture is None
            or payload.humidity is None
            or payload.temperature_c is None
            or payload.rainfall_mm is None
        ):
            raise ValueError("RecommendationInput requires soil_moisture, humidity, temperature_c, and rainfall_mm")
        moisture_score = max(0.0, (45 - payload.soil_moisture) / 45)
        heat_score = max(0.0, (payload.temperature_c - 30) / 20)
        rain_relief = min(1.0, payload.rainfall_mm / 20)
        irrigation_score = (0.55 * moisture_score) + (0.3 * heat_score) - (0.25 * rain_relief)

        if irrigation_score > 0.5:
            irrigation_action = "Irrigate Now"
        elif irrigation_score > 0.25:
            irrigation_action = "Reduce Flow"
        else:
            irrigation_action = "Delay Irrigation"

        humidity_risk = payload.humidity / 100
        rain_risk = min(1.0, payload.rainfall_mm / 30)
        temp_risk = min(1.0, max(0.0, (payload.temperature_c - 22) / 18))
        pest_score = (0.45 * humidity_risk) + (0.35 * rain_risk) + (0.2 * temp_risk)

        if pest_score > 0.7:
            pest_risk = "High"
        elif pest_score > 0.45:
            pest_risk = "Medium"
        else:
            pest_risk = "Low"

        confidence = min(0.95, max(0.55, 0.6 + abs(irrigation_score - 0.35)))
        explanation = (
            f"Soil moisture at {payload.soil_moisture:.1f}% with {payload.rainfall_mm:.1f}mm recent rain "
            f"drives irrigation decision. Humidity at {payload.humidity:.1f}% and temperature "
            f"{payload.temperature_c:.1f}C shape pest risk for {payload.crop_type}."
        )

        ai_rationale = None
        if self.gemini and self.gemini.enabled:
            try:
                ai_rationale = self.gemini.gideon_response(
                    "Explain this irrigation recommendation and pest risk briefly.",
                    {
                        "input": payload.model_dump(),
                        "irrigation_action": irrigation_action,
                        "pest_risk": pest_risk,
                        "confidence": round(confidence, 2),
                    },
                )
            except Exception:
                ai_rationale = None

        return RecommendationResponse(
            irrigation_action=irrigation_action,
            pest_risk=pest_risk,
            confidence=round(confidence, 2),
            explanation=explanation,
            score_breakdown={
                "irrigation_score": round(irrigation_score, 3),
                "pest_score": round(pest_score, 3),
                "moisture_score": round(moisture_score, 3),
                "heat_score": round(heat_score, 3),
                "rain_relief": round(rain_relief, 3),
            },
            ai_rationale=ai_rationale,
        )
