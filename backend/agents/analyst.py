import time
from .models import AgentRun
from .llm.factory import LLMFactory


class AnalystAgent:
    """
    Exigence Section 3.3 :
    Agent IA spécialisé dans la synthèse, les points clés et les décisions.
    """
    SYSTEM_PROMPT = """Tu es l'Agent Analyste expert de Meeting Copilot.
Ton rôle est d'analyser la transcription d'une réunion professionnelle et de produire une synthèse de haute qualité.

Directives strictes :
1. Rédige un résumé global fluide, structuré et professionnel (entre 200 et 300 mots).
2. Extrais entre 5 et 10 points clés essentiels abordés durant la séance.
3. Extrais la liste exhaustive des décisions formelles validées lors de la réunion.
4. Reste strictement fidèle aux faits mentionnés dans le texte. Ne spécule pas.

Tu dois impérativement répondre au format JSON suivant :
{
  "summary": "Le résumé global de 200 à 300 mots ici...",
  "key_points": [
    "Point clé 1",
    "Point clé 2",
    "Point clé 3"
  ],
  "decisions": [
    "Décision 1",
    "Décision 2"
  ]
}"""

    def __init__(self):
        self.llm = LLMFactory.get_llm()

    def run(self, meeting) -> dict:
        """
        Prend un objet Meeting, lit sa transcription, exécute l'analyse
        et persiste les résultats en base de données.
        """
        # 1. Vérification de la présence d'une transcription
        if not hasattr(meeting, 'transcript') or not meeting.transcript.raw_text:
            raise ValueError(f"Aucune transcription disponible pour la réunion {meeting.id}.")

        transcript_text = meeting.transcript.raw_text
        user_prompt = f"Voici la transcription de la réunion '{meeting.title}' :\n\n{transcript_text}"

        start_time = time.time()

        try:
            # 2. Appel au LLM via la Strategy
            result = self.llm.generate_json(
                system_prompt=self.SYSTEM_PROMPT,
                user_prompt=user_prompt
            )

            execution_time = round(time.time() - start_time, 2)

            # 3. Mise à jour de la réunion
            meeting.summary = result.get("summary", "")
            meeting.key_points = result.get("key_points", [])
            meeting.decisions = result.get("decisions", [])
            meeting.save(update_fields=['summary', 'key_points', 'decisions'])

            # 4. Traçabilité dans le journal AgentRun (exigé pour le prof !)
            AgentRun.objects.create(
                meeting=meeting,
                agent_name="AnalystAgent",
                input_data=transcript_text[:500] + "... [tronqué]",
                output_data=result,
                status="success",
                execution_time_seconds=execution_time
            )

            return result

        except Exception as e:
            execution_time = round(time.time() - start_time, 2)
            AgentRun.objects.create(
                meeting=meeting,
                agent_name="AnalystAgent",
                input_data=transcript_text[:500],
                output_data={"error": str(e)},
                status="failed",
                execution_time_seconds=execution_time
            )
            raise e