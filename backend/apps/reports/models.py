from django.conf import settings
from django.db import models

from apps.common.models import BaseModel


class Report(BaseModel):
    class Target(models.TextChoices):
        CLASS = "class"
        ACCOUNT = "account"
        MESSAGE = "message"

    class Status(models.TextChoices):
        PENDING = "pending"
        ESCALATED = "escalated"
        DISMISSED = "dismissed"
        RESOLVED = "resolved"

    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="reports_made"
    )
    target_type = models.CharField(max_length=10, choices=Target.choices)
    target_id = models.UUIDField()
    reason = models.CharField(max_length=100)
    details = models.TextField(blank=True)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.PENDING
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reports_reviewed",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)


class ActivityLog(BaseModel):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    action = models.CharField(max_length=60)
    target_type = models.CharField(max_length=40)
    target_id = models.UUIDField()
    metadata = models.JSONField(default=dict, blank=True)
