from django.urls import path
from .views import (
    MeetingListCreateView,
    MeetingDetailView,
    MeetingAudioUploadView,
    MeetingProcessView,
)

urlpatterns = [
    path('', MeetingListCreateView.as_view(), name='meeting-list-create'),
    path('<uuid:pk>/', MeetingDetailView.as_view(), name='meeting-detail'),
    path('<uuid:pk>/upload-audio/', MeetingAudioUploadView.as_view(), name='meeting-upload-audio'),
    path('<uuid:pk>/process/', MeetingProcessView.as_view(), name='meeting-process'), 
]