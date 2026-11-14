import json
from .adapter import VectorStoreAdapter
from agents.llm.factory import LLMFactory


class RAGService:
    """
    Exigence Section 3.6 & 4.5 :
    Pipeline RAG multi-réunions avec citation exacte des sources et horodatages.
    """
    SYSTEM_PROMPT = """Tu es l'Agent Q&A Mémoire de Meeting Copilot.
Ton rôle est de répondre aux questions de l'utilisateur sur l'historique de ses réunions.

DIRECTIVES CRUCIALES :
1. Réponds UNIQUEMENT et STRICTEMENT à partir des extraits de réunions fournis dans le CONTEXTE.
2. Si l'information ne se trouve pas explicitement dans le contexte, réponds mot pour mot :
   "Information introuvable dans vos réunions."
   (N'invente rien, ne spécule jamais).
3. Cite TOUJOURS le titre de la réunion et l'horodatage [HH:MM:SS] dans ta réponse pour justifier tes propos.

Réponds impérativement au format JSON suivant :
{
  "answer": "Ta réponse claire et sourcée ici (ou 'Information introuvable dans vos réunions.')",
  "has_found": true
}"""

    @staticmethod
    def ask(query: str, user, meeting_id: str = None) -> dict:
        adapter = VectorStoreAdapter.get_instance()

        # Recherche des segments pertinents isolés par l'email de l'utilisateur
        contexts = adapter.search(
            query=query,
            user_email=user.email,
            k=4,
            meeting_id=meeting_id
        )

        if not contexts:
            return {
                "answer": "Information introuvable dans vos réunions.",
                "sources": []
            }

        # Construction du contexte pour le LLM
        context_blocks = []
        for c in contexts:
            context_blocks.append(
                f"- Réunion '{c['meeting_title']}' à {c['timestamp']} :\n  \"{c['text']}\""
            )

        context_str = "\n\n".join(context_blocks)
        user_prompt = f"CONTEXTE DES RÉUNIONS :\n{context_str}\n\nQUESTION DE L'UTILISATEUR :\n{query}"

        llm = LLMFactory.get_llm()
        result = llm.generate_json(
            system_prompt=RAGService.SYSTEM_PROMPT,
            user_prompt=user_prompt
        )

        return {
            "answer": result.get("answer", "Information introuvable dans vos réunions."),
            "sources": contexts
        }