from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core import signing
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.common.email import send_email

from . import serializers, tokens
from .models import User


class Public(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "auth"


def send_verification(user):
    link = f"{settings.FRONTEND_URL}/verify-email?token={tokens.verification_token(user)}"
    send_email(user.email, "Verify your ASTU Class Info account", f"Open to verify: {link}")


class RegisterView(Public):
    def post(self, request):
        s = serializers.RegisterSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        send_verification(s.save())
        return Response({"detail": "Check your email to verify your account."}, status=201)


class VerifyEmailView(Public):
    def post(self, request):
        try:
            pk = tokens.read_verification_token(request.data.get("token", ""))
        except signing.BadSignature:
            raise ValidationError("The link is invalid or expired.") from None
        User.objects.filter(pk=pk).update(is_email_verified=True)
        return Response({"detail": "Email verified."})


class ResendVerificationView(Public):
    def post(self, request):
        user = User.objects.filter(email=str(request.data.get("email", "")).lower(),
                                   is_email_verified=False).first()
        if user:
            send_verification(user)
        return Response({"detail": "If the account needs verification, a link was sent."})


class PasswordResetView(Public):
    def post(self, request):
        user = User.objects.filter(email=str(request.data.get("email", "")).lower(),
                                   is_active=True).first()
        if user:
            token = tokens.password_reset_token.make_token(user)
            link = f"{settings.FRONTEND_URL}/reset-password?uid={user.pk}&token={token}"
            send_email(user.email, "Reset your password", f"Open to reset: {link}")
        return Response({"detail": "If that account exists, a reset link was sent."})


class PasswordResetConfirmView(Public):
    def post(self, request):
        try:
            user = User.objects.filter(pk=request.data.get("uid")).first()
        except (DjangoValidationError, ValueError):
            user = None
        if not user or not tokens.password_reset_token.check_token(
                user, request.data.get("token", "")):
            raise ValidationError("The link is invalid or expired.")
        password = request.data.get("password", "")
        try:
            validate_password(password, user)
        except DjangoValidationError as e:
            raise ValidationError({"password": e.messages}) from None
        user.set_password(password)
        user.save()
        return Response({"detail": "Password changed."})


class LoginView(TokenObtainPairView):
    serializer_class = serializers.LoginSerializer
    throttle_scope = "auth"


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = serializers.MeSerializer

    def get_object(self):
        return self.request.user
