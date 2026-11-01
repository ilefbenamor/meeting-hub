from django.core.mail import send_mail
from rest_framework import generics, permissions

from .serializers import RegisterSerializer, UserSerializer
from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework_simplejwt.tokens import RefreshToken
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from django.contrib.auth import get_user_model


User = get_user_model()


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


class GoogleAuthView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get("credential")
        
        # --- DEBUG : Vérifions ce que Django voit ---
        print("=== DEBUG GOOGLE AUTH ===")
        print("GOOGLE_CLIENT_ID dans Django :", repr(settings.GOOGLE_CLIENT_ID))
        print("Token reçu (début) :", token[:30] if token else "AUCUN TOKEN")
        
        if not token:
            return Response({"error": "Token Google manquant"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            id_info = id_token.verify_oauth2_token(
                token, 
                google_requests.Request(), 
                settings.GOOGLE_CLIENT_ID
            )
            print("Vérification réussie pour l'email :", id_info.get("email"))

            email = id_info.get("email").lower()
            first_name = id_info.get("given_name", "")
            last_name = id_info.get("family_name", "")

            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "first_name": first_name,
                    "last_name": last_name,
                }
            )

            refresh = RefreshToken.for_user(user)

            return Response({
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                },
                "is_new_user": created
            }, status=status.HTTP_200_OK)

        except Exception as e:
            # Affiche l'erreur exacte dans le terminal noir de Django
            print("ERREUR EXACTE :", type(e).__name__, "-", e)
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)