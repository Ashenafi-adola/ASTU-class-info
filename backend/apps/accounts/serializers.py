from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from apps.common import files

from .models import User, UserProfile


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    student_id = serializers.CharField(
        write_only=True, required=False, allow_blank=True, max_length=30
    )

    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "password", "student_id"]

    def validate_email(self, value):
        value = value.lower()
        if value.split("@")[-1] not in settings.ALLOWED_EMAIL_DOMAINS:
            raise serializers.ValidationError("Use your university email address.")
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return value

    def validate_student_id(self, value):
        if value and UserProfile.objects.filter(student_id=value).exists():
            raise serializers.ValidationError("This student ID is already registered.")
        return value

    def validate(self, data):
        user = User(
            email=data["email"],
            first_name=data["first_name"],
            last_name=data.get("last_name"),
        )
        try:
            validate_password(data["password"], user)
        except DjangoValidationError as e:
            raise serializers.ValidationError({"password": e.messages}) from None
        return data

    @transaction.atomic
    def create(self, data):
        student_id = data.pop("student_id", None) or None
        user = User.objects.create_user(**data)
        UserProfile.objects.create(user=user, student_id=student_id)
        return user


class MeSerializer(serializers.ModelSerializer):
    student_id = serializers.CharField(
        source="profile.student_id", read_only=True, default=None
    )

    picture_url = serializers.SerializerMethodField()

    def get_picture_url(self, user):
        profile = getattr(user, "profile", None)
        if not (profile and profile.picture_id and settings.CLOUDINARY_URL):
            return None
        return files.signed_url(profile.picture_id, seconds=3600)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "is_email_verified",
            "first_name",
            "last_name",
            "role",
            "is_staff",
            "student_id",
            "picture_url",
        ]
        read_only_fields = ["email", "role", "is_staff"]
