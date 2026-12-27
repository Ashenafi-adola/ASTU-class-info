from django.conf import settings
from django.db import models

from apps.common.models import BaseModel


class Resource(BaseModel):
    class Category(models.TextChoices):
        LECTURE = "lecture"
        ASSIGNMENT = "assignment"
        REFERENCE = "reference"
        OTHER = "other"

    classroom = models.ForeignKey("classes.Classroom", on_delete=models.CASCADE)
    course = models.ForeignKey(
        "courses.Course", null=True, blank=True, on_delete=models.CASCADE
    )
    uploader = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    category = models.CharField(
        max_length=20, choices=Category.choices, default=Category.OTHER
    )


class ResourceFile(BaseModel):
    resource = models.ForeignKey(
        Resource, on_delete=models.CASCADE, related_name="files"
    )
    cloudinary_public_id = models.CharField(max_length=300)
    original_name = models.CharField(max_length=255)
    mime_type = models.CharField(max_length=150)
    size_bytes = models.PositiveIntegerField()
