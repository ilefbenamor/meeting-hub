import uuid
import os
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError


def validate_audio_extension(value):
    """
    Exigence Section 4.7 du cahier des charges :
    Autoriser uniquement les formats MP3, WAV et M4A.
    """
    ext = os.path.splitext(value.name)[1].lower()
    valid_extensions = ['.mp3', '.wav', '.m4a']
    if ext not in valid_extensions:
        raise ValidationError(f"Format non supporté ({ext}). Formats acceptés : {', '.join(valid_extensions)}")


class Meeting(models.Model):
    STATUS_CHOICES = [
        ('uploaded', 'Enregistrement reçu'),
        ('transcribing', 'Transcription en cours'),
        ('transcribed', 'Transcrit'),
        ('analyzed', 'Analysé par les agents'),
        ('failed', 'Erreur de traitement'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organizer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='organized_meetings'
    )
    title = models.CharField(max_length=255, verbose_name="Titre de la réunion")
    scheduled_at = models.DateTimeField(null=True, blank=True, verbose_name="Date et heure de la réunion")
    
    # Liste d'adresses e-mails : ["jean@gmail.com", "sarah@entreprise.com"]
    guest_emails = models.JSONField(default=list, blank=True, verbose_name="Emails des participants")
    
    # Fichier audio optionnel à la création (peut être téléversé ou enregistré après)
    audio_file = models.FileField(
        upload_to='meetings/audio/%Y/%m/',
        null=True,
        blank=True,
        validators=[validate_audio_extension]
    )
    summary = models.TextField(null=True, blank=True, verbose_name="Résumé global")
    key_points = models.JSONField(default=list, blank=True, verbose_name="Points clés")
    decisions = models.JSONField(default=list, blank=True, verbose_name="Décisions prises")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='uploaded')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.organizer.email} ({self.status})"

class Transcript(models.Model):
    """
    Exigence Section 3.2 et 4.3 :
    Stocke le résultat de la transcription Whisper horodatée.
    """
    meeting = models.OneToOneField(
        Meeting, 
        on_delete=models.CASCADE, 
        related_name='transcript'
    )
    raw_text = models.TextField(verbose_name="Texte brut complet")
    language = models.CharField(max_length=10, default="fr", verbose_name="Langue détectée")
    
    # Format des segments : [{"start": "00:00:02", "end": "00:00:14", "text": "Bonjour à tous..."}]
    segments = models.JSONField(default=list, verbose_name="Segments horodatés")
    
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Transcription de {self.meeting.title} ({self.language})"

    @property
    def formatted_text(self):
        """
        Génère une vue lisible avec l'horodatage [HH:MM:SS] devant chaque segment,
        conforme à l'exigence 3.2 du cahier des charges.
        """
        lines = []
        for seg in self.segments:
            start = seg.get('start', '00:00:00')
            text = seg.get('text', '')
            lines.append(f"[{start}] {text}")
        return "\n".join(lines)