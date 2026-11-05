import requests
from django.conf import settings
from django.core.mail import send_mail
from django.contrib.auth import get_user_model

from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import RegisterSerializer, UserSerializer

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    """Inscription classique avec email et mot de passe"""
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def perform_create(self, serializer):
        user = serializer.save()
        send_mail(
            subject="Bienvenue sur Meeting Copilot",
            message=f"Bonjour {user.first_name or user.email}, votre compte est créé.",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        )


class MeView(generics.RetrieveUpdateAPIView):
    """Permet à React de récupérer les infos de l'utilisateur connecté"""
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class GoogleAuthView(APIView):
    """Connexion Google avec échange de code (comme UniMind)"""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        code = request.data.get("code")
        if not code:
            return Response(
                {"error": "Code d'autorisation manquant"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # 1. Échanger le code contre les tokens Google
        token_endpoint = "https://oauth2.googleapis.com/token"
        token_data = {
            "code": code,
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "redirect_uri": "postmessage",
            "grant_type": "authorization_code",
        }

        token_response = requests.post(token_endpoint, data=token_data)
        if token_response.status_code != 200:
            return Response(
                {"error": "Impossible d'obtenir les jetons Google", "details": token_response.json()}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        tokens = token_response.json()
        access_token = tokens.get("access_token")
        refresh_token = tokens.get("refresh_token")

        # 2. Lire le profil Google
        user_info_resp = requests.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        if user_info_resp.status_code != 200:
            return Response(
                {"error": "Impossible de lire le profil Google"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        profile = user_info_resp.json()
        email = profile.get("email").lower()
        first_name = profile.get("given_name", "")
        last_name = profile.get("family_name", "")

        # 3. Sauvegarder l'utilisateur et ses jetons
        user, _ = User.objects.get_or_create(email=email)
        user.first_name = first_name
        user.last_name = last_name
        user.google_access_token = access_token
        if refresh_token:
            user.google_refresh_token = refresh_token
        user.save()

        # 4. Générer les JWT de l'application
        jwt_refresh = RefreshToken.for_user(user)

        return Response({
            "access": str(jwt_refresh.access_token),
            "refresh": str(jwt_refresh),
            "user": {
                "id": user.id,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name,
            }
        }, status=status.HTTP_200_OK)