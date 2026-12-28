import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.exceptions import ValidationError

from apps.common import access, files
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


CONTENT = b"week one notes"


def test_local_upload_and_download(api, world, settings, tmp_path):
    settings.DEBUG, settings.CLOUDINARY_URL, settings.BASE_DIR = True, "", tmp_path
    rep = api(world["rep"])
    upload = SimpleUploadedFile("week 1.txt", CONTENT, content_type="text/plain")
    room = world["room"].id
    made = rep.post(
        f"/api/resources/{room}/",
        {"title": "Notes", "category": "lecture", "files": [upload]},
        format="multipart",
    )
    assert made.status_code == 201, made.data
    file_id = made.data["files"][0]["id"]
    link = rep.get(f"/api/resources/{room}/files/{file_id}/url/").data["url"]
    path = link.replace(settings.BACKEND_URL, "")

    response = rep.get(path)
    assert b"".join(response.streaming_content) == CONTENT
    assert "week_1.txt" in response["Content-Disposition"]
    assert rep.get(path[:-2] + "x/").status_code == 404  # tampered link
    expired = files.signed_url("resources/a/b.txt", seconds=-1)
    assert rep.get(expired.replace(settings.BACKEND_URL, "")).status_code == 404
    settings.DEBUG = False
    assert rep.get(path).status_code == 404  # never served in production
