from django.conf import settings
from django.db import models

from apps.common.models import BaseModel


class DiscussionMessage(BaseModel):
    classroom = models.ForeignKey("classes.Classroom", on_delete=models.CASCADE)
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    content = models.TextField(blank=True, max_length=4000)
    is_deleted = models.BooleanField(default=False)


class MessageAttachment(BaseModel):
    message = models.ForeignKey(DiscussionMessage, on_delete=models.CASCADE,
                                related_name="attachments")
    cloudinary_public_id = models.CharField(max_length=300)
    original_name = models.CharField(max_length=255)
    mime_type = models.CharField(max_length=150)
    size_bytes = models.PositiveIntegerField()
