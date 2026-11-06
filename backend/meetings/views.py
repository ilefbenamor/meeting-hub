from django.shortcuts import render

# Create your views here.
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.shortcuts import get_object_or_404
from .models import Meeting
from .serializers import MeetingSerializer, MeetingAudioUploadSerializer
from .services import MeetingNotificationService
from .models import Meeting, Transcript
from .transcription.factory import TranscriberFactory


class MeetingListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/meetings/ : Liste des réunions créées par l'utilisateur connecté.
    POST /api/meetings/ : Création d'une réunion et envoi des invitations par e-mail.
    """
    serializer_class = MeetingSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        # Isolation des données : chaque utilisateur ne voit que ses réunions
        return Meeting.objects.filter(organizer=self.request.user)

    def perform_create(self, serializer):
        # 1. Associer automatiquement l'organisateur connecté
        meeting = serializer.save(organizer=self.request.user)
        
        # 2. Déclencher le service d'envoi d'invitations
        MeetingNotificationService.send_invitations(meeting)


class MeetingDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET /api/meetings/{id}/ : 
    Accessible par l'organisateur OU par les personnes invitées dans guest_emails.
    """
    serializer_class = MeetingSerializer
    permission_classes = [permissions.AllowAny] # Permet aux invités avec le lien d'accéder à la réunion

    def get_queryset(self):
        # N'importe qui possédant l'UUID unique peut charger la page de réunion
        return Meeting.objects.all()


class MeetingAudioUploadView(APIView):
    """
    POST /api/meetings/{id}/upload-audio/ :
    Permet d'ajouter ou de remplacer l'enregistrement audio (upload ou direct micro).
    """
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        meeting = get_object_or_404(Meeting, pk=pk, organizer=request.user)
        serializer = MeetingAudioUploadSerializer(meeting, data=request.data, partial=True)

        if serializer.is_valid():
            serializer.save(status='uploaded')
            return Response({
                "message": "Fichier audio enregistré avec succès.",
                "meeting": MeetingSerializer(meeting).data
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class MeetingProcessView(APIView):
    """
    POST /api/meetings/{id}/process/
    Lance la transcription Whisper et enregistre le résultat dans Transcript.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        meeting = get_object_or_404(Meeting, pk=pk, organizer=request.user)

        # 1. Statut en cours de transcription
        meeting.status = 'transcribing'
        meeting.save(update_fields=['status'])

        try:
            # 2. Appel de la Factory pour obtenir Whisper
            transcriber = TranscriberFactory.get_transcriber()
            
            # Récupération du chemin du fichier audio uploadé
            audio_path = meeting.audio_file.path if meeting.audio_file else None
            if not audio_path:
                return Response({"error": "Aucun fichier audio n'a été rattaché à cette réunion."}, status=status.HTTP_400_BAD_REQUEST)

            # 3. Exécution de Whisper
            result = transcriber.transcribe(audio_path)

            # 4. Sauvegarde dans PostgreSQL
            transcript, _ = Transcript.objects.update_or_create(
                meeting=meeting,
                defaults={
                    "raw_text": result.get("raw_text", ""),
                    "language": result.get("language", "fr"),
                    "segments": result.get("segments", []),
                }
            )

            # 5. Statut transcrit avec succès
            meeting.status = 'transcribed'
            meeting.save(update_fields=['status'])

            return Response({
                "message": "Transcription terminée avec succès.",
                "meeting": MeetingSerializer(meeting).data
            }, status=status.HTTP_200_OK)

        except Exception as e:
            meeting.status = 'failed'
            meeting.save(update_fields=['status'])
            return Response(
                {"error": f"Erreur lors de la transcription : {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )