from django.urls import path
from .views import ActionItemUpdateView, AgentRunListView, RAGAskView

urlpatterns = [
    path('actions/<uuid:pk>/', ActionItemUpdateView.as_view(), name='action-update'),
    path('agent-runs/', AgentRunListView.as_view(), name='agent-run-list'),
    path('ask/', RAGAskView.as_view(), name='rag-ask'),
]