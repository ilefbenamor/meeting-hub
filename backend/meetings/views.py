from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.shortcuts import get_object_or_404

from agents.analyst import AnalystAgent
from agents.task_agent import TaskAgent
from .models import Meeting, Transcript
from .serializers import MeetingSerializer, MeetingAudioUploadSerializer
from .services import MeetingNotificationService
from .transcription.factory import TranscriberFactory
from agents.rag.adapter import VectorStoreAdapter


class MeetingListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/meetings/ : Liste des réunions créées par l'utilisateur connecté.
    POST /api/meetings/ : Création d'une réunion et envoi des invitations par e-mail.
    """
    serializer_class = MeetingSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        return Meeting.objects.filter(organizer=self.request.user)

    def perform_create(self, serializer):
        meeting = serializer.save(organizer=self.request.user)
        MeetingNotificationService.send_invitations(meeting)


class MeetingDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET /api/meetings/{id}/ : Accessible avec l'UUID unique de la réunion.
    """
    serializer_class = MeetingSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Meeting.objects.all()


class MeetingAudioUploadView(APIView):
    """
    POST /api/meetings/{id}/upload-audio/ :
    Rattache le fichier audio à la réunion.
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
    Lance Whisper PUIS les agents IA (Analyste + Tâches).
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        meeting = get_object_or_404(Meeting, pk=pk, organizer=request.user)

        # 1. Statut en cours de transcription
        meeting.status = 'transcribing'
        meeting.save(update_fields=['status'])

        try:
            # 2. Transcription via Whisper (Strategy & Factory)
            transcriber = TranscriberFactory.get_transcriber()
            audio_path = meeting.audio_file.path if meeting.audio_file else None
            
            if not audio_path:
                return Response(
                    {"error": "Aucun fichier audio n'a été rattaché à cette réunion."}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

            result = transcriber.transcribe(audio_path)

            # 3. Sauvegarde de la transcription dans PostgreSQL
            transcript, _ = Transcript.objects.update_or_create(
                meeting=meeting,
                defaults={
                    "raw_text": result.get("raw_text", ""),
                    "language": result.get("language", "fr"),
                    "segments": result.get("segments", []),
                }
            )
            transcript, _ = Transcript.objects.update_or_create(
                meeting=meeting,
                defaults={
                    "raw_text": result.get("raw_text", ""),
                    "language": result.get("language", "fr"),
                    "segments": result.get("segments", []),
                }
            )

            # ── NOUVEAU : Indexation vectorielle dans ChromaDB avec ID étiqueté ──
            adapter = VectorStoreAdapter.get_instance()
            adapter.index_transcript(meeting)

            # Exécution des agents
            analyst = AnalystAgent()
            analyst.run(meeting)

            task_agent = TaskAgent()
            task_agent.run(meeting)
            

            # 4. Exécution des Agents IA
            # A. Agent Analyste (Résumé, Décisions, Points clés)
            analyst = AnalystAgent()
            analyst.run(meeting)

            # B. Agent Tâches (Actions concrètes, Questions en suspens)
            task_agent = TaskAgent()
            task_agent.run(meeting)

            # 5. La réunion est maintenant complètement analysée !
            meeting.status = 'analyzed'
            meeting.save(update_fields=['status'])

            return Response({
                "message": "Transcription et analyse par les Agents IA terminées avec succès.",
                "meeting": MeetingSerializer(meeting).data
            }, status=status.HTTP_200_OK)

        except Exception as e:
            meeting.status = 'failed'
            meeting.save(update_fields=['status'])
            return Response(
                {"error": f"Erreur lors du traitement : {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )