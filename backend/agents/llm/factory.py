from .strategies import BaseLLMStrategy, FallbackLLMStrategy

class LLMFactory:
    """
    Patron FACTORY : fournit la stratégie LLM avec cascade de secours.
    """
    @staticmethod
    def get_llm() -> BaseLLMStrategy:
        return FallbackLLMStrategy()