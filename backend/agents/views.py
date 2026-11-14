from rest_framework import generics, permissions
from .models import ActionItem, AgentRun
from .serializers import ActionItemSerializer, AgentRunSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from .rag.service import RAGService


class ActionItemUpdateView(generics.UpdateAPIView):
    """
    PATCH /api/actions/{id}/
    Exigence Section 4.4 : Valider ou modifier une tâche par un humain.
    """
    serializer_class = ActionItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # L'utilisateur ne peut modifier que les tâches des réunions qu'il organise
        return ActionItem.objects.filter(meeting__organizer=self.request.user)


class AgentRunListView(generics.ListAPIView):
    """
    GET /api/agent-runs/
    Exigence Section 4.4 : Consulter le journal d'audit des agents.
    """
    serializer_class = AgentRunSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return AgentRun.objects.filter(meeting__organizer=self.request.user)
    
class RAGAskView(APIView):
    """
    POST /api/ask/
    Exigence Section 4.4 : Poser une question en langage naturel sur les réunions.
    Body JSON : { "query": "Quel budget a été validé ?", "meeting_id": null }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        query = request.data.get("query", "").strip()
        meeting_id = request.data.get("meeting_id", None)

        if not query:
            return Response({"error": "Veuillez fournir une question."}, status=status.HTTP_400_BAD_REQUEST)

        response_data = RAGService.ask(
            query=query,
            user=request.user,
            meeting_id=meeting_id
        )

        return Response(response_data, status=status.HTTP_200_OK)