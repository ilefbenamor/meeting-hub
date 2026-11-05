import math
from abc import ABC, abstractmethod


def format_timestamp(seconds: float) -> str:
    hours = math.floor(seconds / 3600)
    minutes = math.floor((seconds % 3600) / 60)
    secs = math.floor(seconds % 60)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}"


# ─── 1. Interface (Patron STRATEGY) ──────────────────────
class BaseTranscriberStrategy(ABC):
    @abstractmethod
    def transcribe(self, audio_path: str) -> dict:
        pass


# ─── 2. TA STRATÉGIE (Ton code faster-whisper) ───────────
class FasterWhisperTranscriber(BaseTranscriberStrategy):
    """
    Implémentation concrète de la stratégie utilisant faster-whisper
    avec quantification int8 sur CPU (optimisé et rapide).
    """
    def __init__(self, model_size="base"):
        self.model_size = model_size

    def transcribe(self, audio_path: str) -> dict:
        from faster_whisper import WhisperModel

        # TON CODE ICI :
        model = WhisperModel(self.model_size, device="cpu", compute_type="int8")
        segments, info = model.transcribe(audio_path, beam_size=5)

        formatted_segments = []
        full_text_list = []

        # Parcourt les segments comme dans ton projet
        for segment in segments:
            full_text_list.append(segment.text)
            formatted_segments.append({
                "start": format_timestamp(segment.start),
                "end": format_timestamp(segment.end),
                "text": segment.text.strip()
            })

        return {
            "language": info.language,
            "raw_text": " ".join(full_text_list).strip(),
            "segments": formatted_segments
        }