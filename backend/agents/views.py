from rest_framework import generics, permissions
from .models import ActionItem, AgentRun
from .serializers import ActionItemSerializer, AgentRunSerializer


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