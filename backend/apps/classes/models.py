import hashlib
import secrets
from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.common.models import BaseModel


class Classroom(BaseModel):
    class Status(models.TextChoices):
        ACTIVE = "active"
        ARCHIVED = "archived"
        SUSPENDED = "suspended"
        DEACTIVATED = "deactivated"

    department = models.ForeignKey("universities.Department", on_delete=models.PROTECT)
    name = models.CharField(max_length=120)
    section = models.CharField(max_length=30)
    academic_year = models.CharField(max_length=20)
    semester = models.PositiveSmallIntegerField()
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.ACTIVE
    )
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)

    class Meta(BaseModel.Meta):
        constraints = [
            models.UniqueConstraint(
                fields=["department", "name", "section", "academic_year", "semester"],
                condition=models.Q(status="active"),
                name="uniq_active_class",
            )
        ]

    def __str__(self):
        return f"{self.name} {self.section} ({self.academic_year}/{self.semester})"


class Membership(BaseModel):
    class Role(models.TextChoices):
        STUDENT = "student"
        REPRESENTATIVE = "representative"

    class Status(models.TextChoices):
        ACTIVE = "active"
        SUSPENDED = "suspended"
        REMOVED = "removed"
        LEFT = "left"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="memberships"
    )
    classroom = models.ForeignKey(
        Classroom, on_delete=models.CASCADE, related_name="memberships"
    )
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.ACTIVE
    )

    class Meta(BaseModel.Meta):
        constraints = [
            models.UniqueConstraint(
                fields=["user", "classroom"], name="uniq_membership"
            )
        ]


def hash_code(code):
    return hashlib.sha256(code.strip().upper().encode()).hexdigest()


class InvitationCode(BaseModel):
    """course is null for the reusable class code, set for a single-use lecturer code."""

    classroom = models.ForeignKey(
        Classroom, on_delete=models.CASCADE, related_name="invitations"
    )
    course = models.ForeignKey(
        "courses.Course", null=True, blank=True, on_delete=models.CASCADE
    )
    code_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    max_uses = models.PositiveIntegerField(null=True, blank=True)
    use_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)

    @classmethod
    def issue(cls, classroom, user, course=None):
        """Revoke previous codes and return the raw code, which is never stored."""
        cls.objects.filter(classroom=classroom, course=course).update(is_active=False)
        code = "".join(
            secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(10)
        )
        invite = cls.objects.create(
            classroom=classroom,
            course=course,
            created_by=user,
            code_hash=hash_code(code),
            expires_at=timezone.now() + timedelta(days=7),
            max_uses=1 if course else None,
        )
        return code, invite

    @property
    def usable(self):
        return (
            self.is_active
            and self.expires_at > timezone.now()
            and (self.max_uses is None or self.use_count < self.max_uses)
        )
