"""Development stand-in for Cloudinary: private files under backend/media/private.

Used only when DEBUG is on and CLOUDINARY_URL is empty. Like Cloudinary, files are
reachable only through a signed link that expires.
"""

import time
from pathlib import Path

from django.conf import settings
from django.core import signing
from django.http import FileResponse, Http404
from django.utils.text import get_valid_filename

SALT = "local-files"


def enabled():
    return settings.DEBUG and not settings.CLOUDINARY_URL


def _root():
    return Path(settings.BASE_DIR) / "media" / "private"


def save(upload, public_id):
    target = _root() / public_id
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("wb") as out:
        for chunk in upload.chunks():
            out.write(chunk)


def safe_name(name):
    path = Path(get_valid_filename(Path(name).name))
    return f"{path.stem[:80]}{path.suffix.lower()}"


def url(public_id, seconds):
    token = signing.dumps(
        {"id": public_id, "until": int(time.time()) + seconds}, salt=SALT
    )
    return f"{settings.BACKEND_URL.rstrip('/')}/files/{token}/"


def download(request, token):
    try:
        data = signing.loads(token, salt=SALT)
    except signing.BadSignature:
        raise Http404 from None
    path = _root() / data["id"]
    if not enabled() or data["until"] < time.time() or not path.is_file():
        raise Http404
    return FileResponse(path.open("rb"), as_attachment=True, filename=path.name)
