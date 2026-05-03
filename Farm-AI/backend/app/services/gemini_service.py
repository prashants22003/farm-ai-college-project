import json

import google.generativeai as genai

from backend.app.core.config import Settings


class GeminiService:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.api_key = settings.resolved_gemini_api_key
        self.enabled = bool(self.api_key)
        if self.enabled:
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel(settings.gemini_model)

    def gideon_response(self, user_prompt: str, context: dict) -> str:
        if not self.enabled:
            raise RuntimeError("Gemini API key is unavailable")

        system_instruction = """
You are FarmGideon AI, a savvy, modern, and slightly witty agricultural expert.
Your goal is to optimize farm output with minimal input.
When the user asks for advice based on data:
1. Be concise.
2. If irrigation is needed, specify the Why using provided environmental data.
3. Keep the tone professional but warm.
4. If data suggests a risk, highlight it clearly.
"""
        prompt = (
            f"System instruction:\n{system_instruction}\n\n"
            f"Current farm context JSON:\n{json.dumps(context, default=str)}\n\n"
            f"User query:\n{user_prompt}\n\n"
            "Respond in 3-5 concise sentences with one actionable recommendation."
        )
        response = self.model.generate_content(prompt)
        return (response.text or "").strip()

