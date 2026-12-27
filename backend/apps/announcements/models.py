from django.conf import settings
from django.db import models

from apps.common.models import BaseModel


class Announcement(BaseModel):
    classroom = models.ForeignKey("classes.Classroom", on_delete=models.CASCADE)
    course = models.ForeignKey(
        "courses.Course", null=True, blank=True, on_delete=models.CASCADE
    )
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    title = models.CharField(max_length=200)
    content = models.TextField()
