"""Shared fixtures for every app's tests."""

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.classes import services
from apps.classes.models import InvitationCode
from apps.courses.models import Course
from apps.universities.models import Department, University


@pytest.fixture(autouse=True)
def isolate(settings, monkeypatch):
    """Fresh rate limits, and no real email, Telegram or Cloudinary calls."""
    cache.clear()
    settings.BREVO_API_KEY = ""
    settings.TELEGRAM_BOT_TOKEN = ""
    settings.CLOUDINARY_URL = "cloudinary://key:secret@demo"
    monkeypatch.setattr(
        "cloudinary.uploader.upload", lambda f, **kw: {"public_id": kw["public_id"]}
    )
    monkeypatch.setattr(
        "cloudinary.utils.private_download_url",
        lambda public_id, fmt, **kw: f"https://files.example/{public_id}",
    )


@pytest.fixture
def make_user(db):
    def make(name, **extra):
        extra.setdefault("is_email_verified", True)
        return User.objects.create_user(
            f"{name}@astu.edu.et", "pw-Test-12345", full_name=name, **extra
        )

    return make


@pytest.fixture
def api():
    def client(user=None):
        c = APIClient()
        if user:
            c.force_authenticate(user)
        return c

    return client


@pytest.fixture
def department(db):
    uni = University.objects.create(name="ASTU", email_domain="astu.edu.et")
    return Department.objects.create(university=uni, name="CSE", code="CSE")


@pytest.fixture
def world(make_user, department):
    """A class with one representative, one student and one lecturer."""
    rep, student, lecturer = (
        make_user("rep"),
        make_user("student"),
        make_user("lecturer"),
    )
    room = services.create_class(
        rep,
        {
            "department": department,
            "name": "SE",
            "section": "1",
            "academic_year": "2026/27",
            "semester": 1,
        },
    )
    services.join(student, InvitationCode.issue(room, rep)[0])
    course = Course.objects.create(classroom=room, name="DB", code="CSE1")
    services.join(lecturer, InvitationCode.issue(room, rep, course)[0])
    course.refresh_from_db()
    return {
        "rep": rep,
        "student": student,
        "lecturer": lecturer,
        "room": room,
        "course": course,
    }
