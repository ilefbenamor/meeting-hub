import base64
import requests
from email.mime.text import MIMEText
from django.conf import settings


class MeetingNotificationService:
    @staticmethod
    def _refresh_google_token(user):
        """Si l'access_token a expiré, on utilise le refresh_token pour en avoir un nouveau"""
        if not user.google_refresh_token:
            return user.google_access_token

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
        return user.google_access_token

    @staticmethod
    def send_invitations(meeting):
        """Envoie l'invitation avec la Gmail API (comme UniMind)"""
        user = meeting.organizer
        if not user.google_access_token or not meeting.guest_emails:
            return 0

        # Vérifier/rafraîchir le token Google
        token = MeetingNotificationService._refresh_google_token(user)

        organizer_name = f"{user.first_name} {user.last_name}".strip() or user.email
        date_str = meeting.scheduled_at.strftime('%d/%m/%Y à %H:%M') if meeting.scheduled_at else "Date à confirmer"

        subject = f"Invitation : {meeting.title} (organisée par {organizer_name})"
        meeting_url = f"{getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')}/meeting/{meeting.id}"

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
        for dest in meeting.guest_emails:
            # 1. Construction du message MIME
            mime_msg = MIMEText(body)
            mime_msg['to'] = dest
            mime_msg['from'] = user.email
            mime_msg['subject'] = subject

            # 2. Encodage base64 pour Google
            raw = base64.urlsafe_b64encode(mime_msg.as_bytes()).decode()

            # 3. Appel de l'API Gmail
            url = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
            headers = {
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json"
            }
            res = requests.post(url, headers=headers, json={"raw": raw})

            if res.status_code in [200, 202]:
                sent_count += 1
            else:
                print(f"Erreur Gmail API pour {dest}: {res.text}")

        return sent_count