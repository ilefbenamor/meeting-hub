from django.urls import path
from .views import (
    MeetingListCreateView,
    MeetingDetailView,
    MeetingAudioUploadView,
)

urlpatterns = [
    path('', MeetingListCreateView.as_view(), name='meeting-list-create'),
    path('<uuid:pk>/', MeetingDetailView.as_view(), name='meeting-detail'),
    path('<uuid:pk>/upload-audio/', MeetingAudioUploadView.as_view(), name='meeting-upload-audio'),
]