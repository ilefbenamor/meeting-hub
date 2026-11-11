import time
import json
from .models import ActionItem, Question, AgentRun
from .llm.factory import LLMFactory


class TaskAgent:
    """
    Exigence Section 3.4 & 3.5 :
    Agent IA spécialisé dans l'extraction des tâches (Action Items) 
    et la détection des questions restées sans réponse.
    """
    SYSTEM_PROMPT = """Tu es l'Agent Tâches et Suivi de Meeting Copilot.
Ton rôle est d'analyser la transcription d'une réunion professionnelle et d'en extraire avec rigueur :
1. La liste des tâches concrètes à réaliser.
2. La liste des questions posées pendant la séance (en indiquant si elles ont obtenu une réponse ou non).

Règles pour les tâches :
- 'description' : description claire et actionnable de la tâche.
- 'assignee' : prénom ou nom du responsable mentionné (null si non mentionné).
- 'due_date' : date d'échéance au format YYYY-MM-DD si mentionnée (sinon null).
- 'priority' : 'low', 'medium' ou 'high' selon l'urgence du contexte.

Règles pour les questions :
- 'text' : la question exacte ou reformulée.
- 'asked_by' : nom de la personne qui pose la question (null si non identifié).
- 'is_answered' : true si une réponse claire a été apportée en séance, false si la question est restée en suspens / sans réponse.

Réponds IMPÉRATIVEMENT au format JSON strict suivant :
{
  "tasks": [
    {
      "description": "Finaliser le chiffrage cloud",
      "assignee": "Sarah",
      "due_date": null,
      "priority": "high"
    }
  ],
  "questions": [
    {
      "text": "Aura-t-on besoin d'un serveur GPU dédié ?",
      "asked_by": null,
      "is_answered": false
    }
  ]
}"""

    def __init__(self):
        self.llm = LLMFactory.get_llm()

    def run(self, meeting) -> dict:
        if not hasattr(meeting, 'transcript') or not meeting.transcript.raw_text:
            raise ValueError(f"Aucune transcription disponible pour la réunion {meeting.id}.")

        transcript_text = meeting.transcript.raw_text
        user_prompt = f"Voici la transcription de la réunion '{meeting.title}' :\n\n{transcript_text}"

        start_time = time.time()

        try:
            # 1. Appel du LLM avec le prompt d'extraction
            result = self.llm.generate_json(
                system_prompt=self.SYSTEM_PROMPT,
                user_prompt=user_prompt
            )

            execution_time = round(time.time() - start_time, 2)

            # 2. Sauvegarde des tâches (ActionItem) en statut "draft" (contrôle humain)
            tasks_data = result.get("tasks", [])
            # On nettoie les anciennes tâches pour éviter les doublons en cas de re-lancement
            meeting.action_items.all().delete()

            for t in tasks_data:
                ActionItem.objects.create(
                    meeting=meeting,
                    description=t.get("description", "Tâche sans description"),
                    assignee=t.get("assignee"),
                    due_date=t.get("due_date"),
                    priority=t.get("priority", "medium") if t.get("priority") in ['low', 'medium', 'high'] else 'medium',
                    status='draft'  # TOUJOURS 'draft' à l'extraction : l'humain doit valider !
                )

            # 3. Sauvegarde des questions détectées
            questions_data = result.get("questions", [])
            meeting.questions.all().delete()

            for q in questions_data:
                Question.objects.create(
                    meeting=meeting,
                    text=q.get("text", ""),
                    asked_by=q.get("asked_by"),
                    is_answered=bool(q.get("is_answered", False))
                )

            # 4. Enregistrement dans le journal d'audit AgentRun
            AgentRun.objects.create(
                meeting=meeting,
                agent_name="TaskAgent",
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
                agent_name="TaskAgent",
                input_data=transcript_text[:500],
                output_data={"error": str(e)},
                status="failed",
                execution_time_seconds=execution_time
            )
            raise e