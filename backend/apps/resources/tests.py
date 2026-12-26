from django.core.files.uploadedfile import SimpleUploadedFile


def base(world):
    return f"/api/resources/{world['room'].id}/"


def upload(api, user, world, **extra):
    f = SimpleUploadedFile("notes.pdf", b"%PDF-1.7", "application/pdf")
    return api(user).post(base(world), {"title": "Notes", "files": [f], **extra},
                          format="multipart")


def test_lecturer_uploads_to_own_course_only(api, world):
    assert upload(api, world["lecturer"], world).status_code == 403
    r = upload(api, world["lecturer"], world, course=str(world["course"].id))
    assert r.status_code == 201


def test_student_cannot_upload(api, world):
    assert upload(api, world["student"], world).status_code == 403


def test_file_url_requires_access(api, world, make_user):
    file_id = upload(api, world["rep"], world).data["files"][0]["id"]
    url = f"{base(world)}files/{file_id}/url/"
    assert api(world["student"]).get(url).status_code == 200
    assert api(world["lecturer"]).get(url).status_code == 404
    assert api(make_user("outsider")).get(url).status_code == 404
