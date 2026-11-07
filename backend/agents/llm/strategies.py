import os
import json
import logging
from abc import ABC, abstractmethod
from django.conf import settings

logger = logging.getLogger("MeetingCopilot-LLM")


class BaseLLMStrategy(ABC):
    @abstractmethod
    def generate_json(self, system_prompt: str, user_prompt: str) -> dict:
        pass


class FallbackLLMStrategy(BaseLLMStrategy):
    """
    Patron STRATEGY + CHAIN OF RESPONSIBILITY :
    Tente les LLM par ordre de priorité. En cas d'erreur de quota ou de panne,
    bascule instantanément sur le modèle suivant.
    """
    def __init__(self):
        # 1. Groq Client
        self.groq_api_key = os.getenv("GROQ_API_KEY")
        self.groq_client = None
        if self.groq_api_key:
            from groq import Groq
            self.groq_client = Groq(api_key=self.groq_api_key)

        # 2. Google Gemini Client
        self.google_api_key = os.getenv("GOOGLE_API_KEY")
        if self.google_api_key:
            import google.generativeai as genai
            genai.configure(api_key=self.google_api_key)

        # 3. OpenRouter Client
        self.openrouter_api_key = os.getenv("OPENROUTER_API_KEY")
        self.openrouter_client = None
        if self.openrouter_api_key:
            from openai import OpenAI
            self.openrouter_client = OpenAI(
                api_key=self.openrouter_api_key,
                base_url="https://openrouter.ai/api/v1"
            )

    def generate_json(self, system_prompt: str, user_prompt: str) -> dict:
        # ─── NIVEAU 1 : GROQ (Llama 3.3 70B) ──────────────────────
        if self.groq_client:
            try:
                response = self.groq_client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.1
                )
                logger.info("✅ LLM: Groq Llama 3.3 OK")
                return json.loads(response.choices[0].message.content)
            except Exception as e:
                logger.warning(f"⚠️ Groq indisponible ({e}) -> Bascule sur Gemini...")

        # ─── NIVEAU 2 : GEMINI (Google 2.5 Flash / 1.5 Pro) ────────
        if self.google_api_key:
            try:
                import google.generativeai as genai
                model = genai.GenerativeModel(
                    "gemini-2.5-flash",
                    generation_config={"response_mime_type": "application/json"}
                )
                full_prompt = f"SYSTEM INSTRUCTION:\n{system_prompt}\n\nUSER QUERY:\n{user_prompt}"
                response = model.generate_content(full_prompt)
                logger.info("✅ LLM: Google Gemini OK")
                return json.loads(response.text)
            except Exception as e:
                logger.warning(f"⚠️ Gemini indisponible ({e}) -> Bascule sur OpenRouter...")

        # ─── NIVEAU 3 : OPENROUTER (Mistral Large) ─────────────────
        if self.openrouter_client:
            try:
                response = self.openrouter_client.chat.completions.create(
                    model="mistralai/mistral-large",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.1
                )
                logger.info("✅ LLM: OpenRouter Mistral OK")
                return json.loads(response.choices[0].message.content)
            except Exception as e:
                logger.error(f"⚠️ OpenRouter indisponible ({e})")

        raise RuntimeError("Tous les services LLM de la cascade sont momentanément indisponibles.")