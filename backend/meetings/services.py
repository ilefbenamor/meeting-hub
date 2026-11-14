import base64
import requests
from email.mime.text import MIMEText
from django.conf import settings
from django.core.mail import send_mail


class MeetingNotificationService:
    @staticmethod
    def _refresh_google_token(user):
        """Rafraîchit l'access_token Google si nécessaire."""
        if not user.google_refresh_token or not getattr(settings, 'GOOGLE_CLIENT_SECRET', None):
            return user.google_access_token
        try:
            url = "https://oauth2.googleapis.com/token"
            data = {
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "refresh_token": user.google_refresh_token,
                "grant_type": "refresh_token"
            }
            res = requests.post(url, data=data)
            if res.status_code == 200:
                new_access_token = res.json().get("access_token")
                user.google_access_token = new_access_token
                user.save(update_fields=['google_access_token'])
                return new_access_token
        except Exception as e:
            print(f"Erreur refresh token Google : {e}")
        return user.google_access_token

    @staticmethod
    def send_invitations(meeting):
        """
        Envoie les invitations aux invités avec double sécurité :
        1. Via l'API Gmail si l'utilisateur s'est connecté via Google.
        2. Via le service standard Django (SMTP ou Console) en secours.
        """
        user = meeting.organizer
        if not meeting.guest_emails:
            print("ℹ️ Aucun invité spécifié pour cette réunion.")
            return 0

        organizer_name = f"{user.first_name} {user.last_name}".strip() or user.email
        date_str = meeting.scheduled_at.strftime('%d/%m/%Y à %H:%M') if meeting.scheduled_at else "Date à confirmer"
        
        # Lien cliquable vers la salle de réunion sur la plateforme
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        meeting_url = f"{frontend_url}/meeting/{meeting.id}"

        subject = f"Invitation : {meeting.title} (organisée par {organizer_name})"
        body = (
            f"Bonjour,\n\n"
            f"{organizer_name} vous invite à participer à une réunion sur Meeting Copilot :\n\n"
            f"📌 Titre : {meeting.title}\n"
            f"📅 Date : {date_str}\n\n"
            f"👉 Cliquez sur ce lien pour rejoindre directement la réunion :\n"
            f"{meeting_url}\n\n"
            f"Cette séance sera analysée par notre copilote multi-agents.\n"
            f"Un compte-rendu avec le résumé, les décisions clés et vos tâches de suivi vous sera envoyé à l'issue de la séance.\n\n"
            f"Cordialement,\n"
            f"{organizer_name}"
        )

        sent_count = 0

        # --- MÉTHODE 1 : Tentative via l'API Gmail (si token Google présent) ---
        if getattr(user, 'google_access_token', None):
            try:
                token = MeetingNotificationService._refresh_google_token(user)
                for dest in meeting.guest_emails:
                    mime_msg = MIMEText(body)
                    mime_msg['to'] = dest
                    mime_msg['from'] = user.email
                    mime_msg['subject'] = subject

                    raw = base64.urlsafe_b64encode(mime_msg.as_bytes()).decode()
                    url = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
                    headers = {
                        "Authorization": f"Bearer {token}",
                        "Content-Type": "application/json"
                    }
                    res = requests.post(url, headers=headers, json={"raw": raw})

                    if res.status_code in [200, 202]:
                        sent_count += 1
                        print(f"✅ [Gmail API] Email envoyé à {dest}")
                    else:
                        print(f"❌ [Gmail API] Erreur pour {dest}: {res.text}")
                
                if sent_count > 0:
                    return sent_count
            except Exception as e:
                print(f"⚠️ Échec Gmail API, bascule sur le mail standard : {e}")

        # --- MÉTHODE 2 : Fallback Standard Django (SMTP ou Console) ---
        try:
            send_mail(
                subject=subject,
                message=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=meeting.guest_emails,
                fail_silently=False,
            )
            print(f"✅ [Django Mail] Email envoyé à {meeting.guest_emails}")
            return len(meeting.guest_emails)
        except Exception as e:
            print(f"❌ Erreur critique d'envoi d'email : {e}")
            return 0