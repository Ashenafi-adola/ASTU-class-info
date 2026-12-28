from django.conf import settings
from django.db import models

from apps.common.models import BaseModel


class Notification(BaseModel):
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    classroom = models.ForeignKey(
        "classes.Classroom", null=True, blank=True, on_delete=models.CASCADE
    )  # null = personal
    notification_type = models.CharField(max_length=30)
    reference_id = models.UUIDField()
    message = models.CharField(max_length=255)
    is_read = models.BooleanField(default=False)


class TelegramLink(BaseModel):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    telegram_chat_id = models.BigIntegerField(unique=True)
    is_active = models.BooleanField(default=True)


class TelegramLinkCode(BaseModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    code_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
