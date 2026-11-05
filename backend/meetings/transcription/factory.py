from .strategies import BaseTranscriberStrategy, FasterWhisperTranscriber

class TranscriberFactory:
    """
    Patron FACTORY : instancie la stratégie de transcription.
    """
    @staticmethod
    def get_transcriber() -> BaseTranscriberStrategy:
        return FasterWhisperTranscriber(model_size="base")