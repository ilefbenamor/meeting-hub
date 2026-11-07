import uuid
from django.db import models
from meetings.models import Meeting


class ActionItem(models.Model):
    """Tâche extraite par l'Agent Tâches."""
    STATUS_CHOICES = [
        ('draft', 'Brouillon (À valider)'),
        ('validated', 'Validée'),
        ('done', 'Terminée'),
    ]

    PRIORITY_CHOICES = [
        ('low', 'Basse'),
        ('medium', 'Moyenne'),
        ('high', 'Haute'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='action_items')
    description = models.TextField(verbose_name="Description de la tâche")
    assignee = models.CharField(max_length=255, null=True, blank=True, verbose_name="Responsable")
    due_date = models.DateField(null=True, blank=True, verbose_name="Échéance")
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='medium')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.description[:40]}... ({self.assignee or 'Non assigné'})"


class Question(models.Model):
    """Questions posées en réunion (pour le calcul du score de santé)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='questions')
    text = models.TextField(verbose_name="Texte de la question")
    asked_by = models.CharField(max_length=255, null=True, blank=True, verbose_name="Auteur")
    is_answered = models.BooleanField(default=False, verbose_name="Répondue en réunion ?")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Question : {self.text[:50]}"


class AgentRun(models.Model):
    """Journal d'audit du Système Multi-Agents (Traçabilité obligatoire pour le prof)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='agent_runs')
    agent_name = models.CharField(max_length=50, verbose_name="Nom de l'agent")
    input_data = models.TextField(verbose_name="Entrée de l'agent")
    output_data = models.JSONField(default=dict, verbose_name="Sortie JSON de l'agent")
    status = models.CharField(max_length=20, default='success')
    execution_time_seconds = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.agent_name} - {self.meeting.title} ({self.status})"