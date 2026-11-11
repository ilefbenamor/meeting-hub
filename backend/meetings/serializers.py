from rest_framework import serializers
from django.core.validators import validate_email
from django.core.exceptions import ValidationError as DjangoValidationError
from .models import Meeting
from agents.serializers import ActionItemSerializer, QuestionSerializer


class MeetingSerializer(serializers.ModelSerializer):
    organizer_email = serializers.EmailField(source='organizer.email', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    action_items = ActionItemSerializer(many=True, read_only=True) # <--- AJOUT
    questions = QuestionSerializer(many=True, read_only=True) 

    class Meta:
        model = Meeting
        fields = [
            'id',
            'title',
            'scheduled_at',
            'guest_emails',
            'audio_file',
            'status',
            'status_display',
            'organizer_email',
            'transcript', 
            'summary', 'key_points', 'decisions',
            'action_items', 'questions',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'status', 'created_at', 'updated_at']

    def validate_guest_emails(self, value):
        """
        Vérifie que chaque élément de la liste est un e-mail valide.
        """
        if not isinstance(value, list):
            raise serializers.ValidationError("Les emails des invités doivent être fournis sous forme de liste.")

        cleaned_emails = []
        for email in value:
            email = email.strip().lower()
            if not email:
                continue
            try:
                validate_email(email)
                cleaned_emails.append(email)
            except DjangoValidationError:
                raise serializers.ValidationError(f"'{email}' n'est pas une adresse e-mail valide.")

        return cleaned_emails


class MeetingAudioUploadSerializer(serializers.ModelSerializer):
    """
    Serializer dédié à l'upload ou à l'enregistrement micro du fichier audio.
    """
    class Meta:
        model = Meeting
        fields = ['audio_file']

    def validate_audio_file(self, value):
        if not value:
            raise serializers.ValidationError("Aucun fichier audio n'a été fourni.")
        # Limite de taille paramétrable : 50 Mo par exemple
        max_size_mb = 50
        if value.size > max_size_mb * 1024 * 1024:
            raise serializers.ValidationError(f"Le fichier audio ne doit pas dépasser {max_size_mb} Mo.")
        return value

