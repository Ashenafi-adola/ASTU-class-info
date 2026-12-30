from django.conf import settings

from apps.common.email import send_email

from . import tokens
from .models import User


def find_user(email, **filters):
    email = email.strip().lower()
    return User.objects.filter(email=email, **filters).first()


def send_verification(user):
    link = (
        f"{settings.FRONTEND_URL}/verify-email?token={tokens.verification_token(user)}"
    )
    send_email(
        user.email, "Verify your ASTU Class Info account", f"Open to verify: {link}"
    )


def send_password_reset(user):
    token = tokens.password_reset_token.make_token(user)
    link = f"{settings.FRONTEND_URL}/reset-password?uid={user.pk}&token={token}"
    send_email(user.email, "Reset your password", f"Open to reset: {link}")
