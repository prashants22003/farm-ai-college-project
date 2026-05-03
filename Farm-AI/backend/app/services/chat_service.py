from datetime import datetime
from typing import Any

from backend.app.core.config import Settings
from backend.app.models.schemas import ChatMessage, ChatResponse
from backend.app.services.gemini_service import GeminiService
from backend.app.storage.farm_store import FarmStore
from backend.app.storage.json_store import JsonStore


class ChatService:
    def __init__(self, settings: Settings, store: JsonStore):
        self.settings = settings
        self.store = store
        self.farm_store = FarmStore(settings, store)
        self.gemini = GeminiService(settings)

    def chat(
        self,
        session_id: str,
        message: str,
        page: str | None = None,
        page_context: dict[str, Any] | None = None,
        farm_id: str | None = None,
        farm_scope: str = "auto",
    ) -> ChatResponse:
        mode = "mock"
        if self.settings.chatbot_mode == "llm" and not self.settings.resolved_gemini_api_key:
            mode = "llm-disabled"
        elif self.settings.resolved_gemini_api_key:
            mode = "gemini"

        session_meta = self.store.read("chat_session_meta.json", {})
        last_farm_id = (session_meta.get(session_id) or {}).get("last_resolved_farm_id")
        resolution = self._resolve_farm(message, farm_id, last_farm_id, farm_scope)
        context_used = self._build_context(page, page_context, resolution["resolved_farm_id"], farm_scope)

        history = self.store.read("chat_sessions.json", {})
        conversation = history.get(session_id, [])
        conversation.append(
            ChatMessage(
                role="user",
                content=f"[page={page or 'unknown'}] {message}",
                timestamp=datetime.utcnow(),
            ).model_dump(mode="json")
        )

        if resolution["needs_clarification"]:
            reply = self._clarification_prompt(resolution["candidate_farms"])
        elif mode == "llm-disabled":
            reply = (
                "LLM mode is configured but API key is missing. I can still help in mock mode with irrigation, "
                "weather, and pest suggestions."
            )
        elif mode == "gemini":
            try:
                reply = self.gemini.gideon_response(message, context_used)
            except Exception:
                reply = self._mock_reply(message, context_used)
                mode = "mock"
        else:
            reply = self._mock_reply(message, context_used)

        conversation.append(
            ChatMessage(role="assistant", content=reply, timestamp=datetime.utcnow()).model_dump(mode="json")
        )
        history[session_id] = conversation
        self.store.write("chat_sessions.json", history)

        if resolution["resolved_farm_id"]:
            session_meta[session_id] = {
                "last_resolved_farm_id": resolution["resolved_farm_id"],
                "updated_at": datetime.utcnow().isoformat(),
            }
            self.store.write("chat_session_meta.json", session_meta)
            self.farm_store.append_event(
                resolution["resolved_farm_id"],
                {
                    "timestamp": datetime.utcnow().isoformat(),
                    "type": "chat_turn",
                    "payload": {"session_id": session_id, "question": message, "reply": reply},
                },
            )

        return ChatResponse(
            session_id=session_id,
            mode=mode,
            reply=reply,
            suggestions=[
                "Show irrigation recommendation",
                "Summarize weather trend",
                "Explain pest risk score",
            ],
            context_used=context_used,
            resolved_farm_id=resolution["resolved_farm_id"],
            needs_farm_clarification=resolution["needs_clarification"],
            candidate_farms=resolution["candidate_farms"],
        )

    def _build_context(
        self,
        page: str | None,
        page_context: dict[str, Any] | None,
        farm_id: str | None,
        farm_scope: str,
    ) -> dict[str, Any]:
        crop_records = self.store.read("crop_records.json", [])
        weather_logs = self.store.read("weather_logs.json", [])
        farms = self.farm_store.list_farms()
        latest_snapshot = self.farm_store.get_latest_telemetry(farm_id) if farm_id else None

        if farm_id:
            scoped_records = [row for row in crop_records if row.get("farm_id") == farm_id]
            scoped_weather = [row for row in weather_logs if row.get("farm_id") == farm_id]
            active_farm = self.farm_store.get_farm(farm_id)
        else:
            scoped_records = crop_records
            scoped_weather = weather_logs
            active_farm = None

        latest_crop = scoped_records[-1]["crop_name"] if scoped_records else None
        context = {
            "page": page,
            "farm_scope": farm_scope,
            "resolved_farm_id": farm_id,
            "farms_count": len(farms),
            "farm_names": [farm.name for farm in farms],
            "crop_records_count": len(scoped_records),
            "has_weather_context": len(scoped_weather) > 0,
            "latest_crop": latest_crop,
            "latest_weather": scoped_weather[-1]["current"] if scoped_weather else None,
            "active_farm": active_farm.model_dump(mode="json") if active_farm else None,
            "latest_telemetry": latest_snapshot.model_dump(mode="json") if latest_snapshot else None,
        }
        if page_context:
            context["page_context"] = page_context
        return context

    def _resolve_farm(
        self,
        message: str,
        requested_farm_id: str | None,
        fallback_farm_id: str | None,
        farm_scope: str,
    ) -> dict[str, Any]:
        farms = self.farm_store.list_farms()
        if farm_scope == "global":
            return {"resolved_farm_id": None, "needs_clarification": False, "candidate_farms": []}
        if requested_farm_id and self.farm_store.get_farm(requested_farm_id):
            return {"resolved_farm_id": requested_farm_id, "needs_clarification": False, "candidate_farms": []}

        lowered = message.lower()
        name_matches = [farm for farm in farms if farm.name.lower() in lowered]
        if len(name_matches) == 1:
            return {"resolved_farm_id": name_matches[0].farm_id, "needs_clarification": False, "candidate_farms": []}
        if len(name_matches) > 1:
            return {
                "resolved_farm_id": None,
                "needs_clarification": True,
                "candidate_farms": [farm.name for farm in name_matches],
            }

        if fallback_farm_id and self.farm_store.get_farm(fallback_farm_id):
            return {"resolved_farm_id": fallback_farm_id, "needs_clarification": False, "candidate_farms": []}

        if len(farms) > 1 and farm_scope == "auto":
            ambiguous_markers = ["farm", "field", "plot", "zone", "which one", "that farm"]
            if any(marker in lowered for marker in ambiguous_markers):
                return {
                    "resolved_farm_id": None,
                    "needs_clarification": True,
                    "candidate_farms": [farm.name for farm in farms[:4]],
                }
        default_farm_id = self.farm_store.get_default_farm_id()
        if default_farm_id and self.farm_store.get_farm(default_farm_id):
            return {"resolved_farm_id": default_farm_id, "needs_clarification": False, "candidate_farms": []}

        if len(farms) > 1 and farm_scope == "auto":
            return {
                "resolved_farm_id": None,
                "needs_clarification": True,
                "candidate_farms": [farm.name for farm in farms[:4]],
            }
        return {"resolved_farm_id": farms[0].farm_id if farms else None, "needs_clarification": False, "candidate_farms": []}

    def _clarification_prompt(self, farms: list[str]) -> str:
        options = ", ".join(farms) if farms else "your available farms"
        return (
            "I can help, but I am not sure which farm you mean. "
            f"Please specify one of these farms: {options}. "
            "You can also ask for a global summary."
        )

    def _mock_reply(self, message: str, context: dict[str, Any]) -> str:
        text = message.lower()
        latest_crop = context.get("latest_crop")
        crop_note = f" Latest tracked crop is {latest_crop}." if latest_crop else ""
        scope_note = ""
        if context.get("resolved_farm_id"):
            scope_note = f" Scope farm: {context.get('resolved_farm_id')}."
        elif context.get("farm_scope") == "global":
            scope_note = " Scope: global across farms."
        if "irrig" in text:
            return (
                "Prioritize zones with moisture below 35% and run irrigation in short cycles to avoid runoff."
                + crop_note
                + scope_note
            )
        if "pest" in text:
            return (
                "Humidity above 70% can increase fungal pressure. Plan preventive action only if risk stays elevated."
                + crop_note
                + scope_note
            )
        if "weather" in text:
            return (
                "Use the forecast page to compare rain windows with irrigation needs and delay watering before rain."
                + scope_note
            )
        return (
            "I can help with irrigation timing, weather interpretation, crop records, and pest-risk actions."
            + f" I can see {context.get('crop_records_count', 0)} crop records in your system."
            + scope_note
        )
