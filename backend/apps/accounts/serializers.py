from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User, UserProfile


class RegisterSerializer(serializers.ModelSerializer):
    student_id = serializers.CharField(required=False, allow_blank=True, max_length=30)
    class Meta:
        model = User
        fields = [
            "id", "email", "first_name", "last_name", "password", "student_id"
        ]

    def validate_email(self, value):
        value = value.lower()
        if value.split("@")[-1] not in settings.ALLOWED_EMAIL_DOMAINS:
            raise serializers.ValidationError("Use your university email address.")
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_student_id(self, value):
        if value and UserProfile.objects.filter(student_id=value).exists():
            raise serializers.ValidationError("This student ID is already registered.")
        return value

    def validate(self, data):
        validate_password(data["password"])
        return data

    @transaction.atomic
    def create(self, data):
        student_id = data.pop("student_id", None) or None
        user = User.objects.create_user(**data)
        UserProfile.objects.create(user=user, student_id=student_id)
        return user


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = [
            "id", "user", "student_id", "profile_picture"
        ]


class MeSerializer(serializers.ModelSerializer):
    student_id = serializers.CharField(source="profile.student_id", read_only=True, default=None)

    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "student_id", "telegram", "role", "is_staff"]
        read_only_fields = ["email", "role", "is_staff"]
