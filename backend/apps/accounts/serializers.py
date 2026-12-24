from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User, UserProfile


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    full_name = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True)
    password_confirm = serializers.CharField(write_only=True)
    student_id = serializers.CharField(required=False, allow_blank=True, max_length=30)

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
        if data["password"] != data.pop("password_confirm"):
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        validate_password(data["password"])
        return data

    @transaction.atomic
    def create(self, data):
        student_id = data.pop("student_id", None) or None
        user = User.objects.create_user(**data)
        UserProfile.objects.create(user=user, student_id=student_id)
        return user


class LoginSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        attrs["email"] = attrs["email"].lower()
        data = super().validate(attrs)
        if not self.user.is_email_verified:
            raise serializers.ValidationError({"detail": "Verify your email before logging in."})
        return data


class MeSerializer(serializers.ModelSerializer):
    student_id = serializers.CharField(source="profile.student_id", read_only=True, default=None)

    class Meta:
        model = User
        fields = ["id", "email", "full_name", "student_id", "is_staff"]
        read_only_fields = ["email", "is_staff"]
