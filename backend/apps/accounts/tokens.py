from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.core import signing

SALT = "email-verify"


def verification_token(user):
    return signing.dumps(str(user.pk), salt=SALT)


def read_verification_token(token):
    return signing.loads(token, salt=SALT, max_age=60 * 60 * 24)


password_reset_token = PasswordResetTokenGenerator()
