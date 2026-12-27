"""Email over HTTPS (Brevo), because free Render services block SMTP ports."""

import logging

import requests
from django.conf import settings

log = logging.getLogger(__name__)


def send_email(to, subject, text):
    if not settings.BREVO_API_KEY:
        log.warning("EMAIL (console) to=%s subject=%s\n%s", to, subject, text)
        return True
    try:
        requests.post(
            "https://api.brevo.com/v3/smtp/email",
            timeout=10,
            headers={"api-key": settings.BREVO_API_KEY},
            json={
                "sender": {"email": settings.EMAIL_FROM},
                "to": [{"email": to}],
                "subject": subject,
                "textContent": text,
            },
        ).raise_for_status()
        return True
    except requests.RequestException:
        log.exception("Email delivery failed")
        return False
