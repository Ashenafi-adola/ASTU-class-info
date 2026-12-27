import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.exceptions import ValidationError

from apps.common import access
from apps.common.files import validate_upload


@pytest.mark.parametrize(
    "name,data,mime",
    [
        ("a.pdf", b"%PDF-1.7", "application/pdf"),
        ("a.txt", b"hello", "text/plain"),
    ],
)
def test_valid_files(name, data, mime):
    validate_upload(SimpleUploadedFile(name, data, mime))


@pytest.mark.parametrize(
    "name,data,mime",
    [
        ("a.exe", b"MZ", "application/octet-stream"),
        ("a.pdf", b"not a pdf", "application/pdf"),
        ("a.pdf", b"%PDF" + b"0" * (10 * 1024 * 1024), "application/pdf"),
    ],
)
def test_invalid_files(name, data, mime):
    with pytest.raises(ValidationError):
        validate_upload(SimpleUploadedFile(name, data, mime))


def test_lecturer_is_not_a_member(world):
    assert not access.is_member(world["lecturer"], world["room"])
    assert access.is_member(world["student"], world["room"])


def test_unverified_user_is_blocked(api, make_user):
    user = make_user("new", is_email_verified=False)
    assert api(user).get("/api/classes/").status_code == 403
