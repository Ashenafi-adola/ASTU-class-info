from django.conf import settings
from django.db import models

from apps.common.models import BaseModel


class Course(BaseModel):
    classroom = models.ForeignKey(
        "classes.Classroom", on_delete=models.CASCADE, related_name="courses"
    )
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=30)
    description = models.TextField(blank=True)
    lecturer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="taught_courses",
    )

    class Meta(BaseModel.Meta):
        constraints = [
            models.UniqueConstraint(
                fields=["classroom", "code"], name="uniq_course_code"
            ),
            models.UniqueConstraint(
                fields=["classroom", "lecturer"], name="one_course_per_lecturer"
            ),
        ]

    def __str__(self):
        return f"{self.code} {self.name}"
