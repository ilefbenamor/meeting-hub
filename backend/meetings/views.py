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