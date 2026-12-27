from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core import signing
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import files
from apps.common.email import send_email

from . import tokens
from .models import User, UserProfile
from .serializers import MeSerializer, RegisterSerializer


class Public(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "auth"

    def field(self, name):
        """Read a string from the body, tolerating non-object JSON."""
        data = self.request.data
        return str(data.get(name) or "") if hasattr(data, "get") else ""


def send_verification(user):
    link = (
        f"{settings.FRONTEND_URL}/verify-email?token={tokens.verification_token(user)}"
    )
    send_email(
        user.email, "Verify your ASTU Class Info account", f"Open to verify: {link}"
    )


def find_user(email, **filters):
    email = email.strip().lower()
    return User.objects.filter(email=email, **filters).first()


class RegisterView(Public, generics.CreateAPIView):
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        send_verification(serializer.save())
        return Response(
            {"detail": "Check your email to verify your account."},
            status=status.HTTP_201_CREATED,
        )


class VerifyEmailView(Public):
    def post(self, request):
        try:
            pk = tokens.read_verification_token(self.field("token"))
        except signing.BadSignature:
            raise ValidationError("The link is invalid or expired.") from None
        if not User.objects.filter(pk=pk).update(is_email_verified=True):
            raise ValidationError("The link is invalid or expired.")
        return Response({"detail": "Email verified."})


class ResendVerificationView(Public):
    def post(self, request):
        user = find_user(self.field("email"), is_email_verified=False, is_active=True)
        if user:
            send_verification(user)
        return Response(
            {"detail": "If the account needs verification, a link was sent."}
        )


class PasswordResetView(Public):
    def post(self, request):
        user = find_user(self.field("email"), is_active=True)
        if user:
            token = tokens.password_reset_token.make_token(user)
            link = f"{settings.FRONTEND_URL}/reset-password?uid={user.pk}&token={token}"
            send_email(user.email, "Reset your password", f"Open to reset: {link}")
        return Response({"detail": "If that account exists, a reset link was sent."})


class PasswordResetConfirmView(Public):
    def post(self, request):
        try:
            user = User.objects.filter(
                pk=self.field("uid") or None, is_active=True
            ).first()
        except (DjangoValidationError, ValueError, TypeError):
            user = None
        token = self.field("token")
        if not user or not tokens.password_reset_token.check_token(user, token):
            raise ValidationError("The link is invalid or expired.")
        password = self.field("password")
        try:
            validate_password(password, user)
        except DjangoValidationError as e:
            raise ValidationError({"password": e.messages}) from None
        user.set_password(password)
        user.save(update_fields=["password"])
        return Response({"detail": "Password changed."})


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = MeSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class PictureView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        upload = request.FILES.get("picture")
        if not upload or not upload.name.lower().endswith(
            (".jpg", ".jpeg", ".png", ".webp")
        ):
            raise ValidationError("Choose a JPG, PNG or WEBP picture.")
        stored = files.store(upload, "profiles")  # checks content and the 10 MB limit
        UserProfile.objects.update_or_create(
            user=request.user, defaults={"picture_id": stored["cloudinary_public_id"]}
        )
        return Response(status=204)
