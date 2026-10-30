from django.core.mail import send_mail
from rest_framework import generics, permissions

from .serializers import RegisterSerializer, UserSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def perform_create(self, serializer):
        user = serializer.save()
        send_mail(
            subject="Bienvenue sur Meeting Copilot",
            message=f"Bonjour {user.first_name or user.email}, votre compte est créé.",
            from_email=None,
            recipient_list=[user.email],
        )


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user