"""Upload validation and private Cloudinary storage (SRS Appendix B, FR-39)."""

import mimetypes
import time
import uuid
from pathlib import Path

import cloudinary.uploader
import cloudinary.utils
from django.conf import settings
from rest_framework.exceptions import ValidationError

from . import local_storage

OLE = b"\xd0\xcf\x11\xe0"
ZIP = b"PK\x03\x04"
ALLOWED = {  # extension: accepted leading bytes (None = must be UTF-8 text)
    ".pdf": (b"%PDF",),
    ".doc": (OLE,),
    ".xls": (OLE,),
    ".ppt": (OLE,),
    ".docx": (ZIP,),
    ".xlsx": (ZIP,),
    ".pptx": (ZIP,),
    ".jpg": (b"\xff\xd8\xff",),
    ".jpeg": (b"\xff\xd8\xff",),
    ".png": (b"\x89PNG",),
    ".webp": (b"RIFF",),
    ".txt": None,
}


def validate_upload(f):
    ext = Path(f.name).suffix.lower()
    if ext not in ALLOWED:
        raise ValidationError(f"{f.name}: file type is not allowed.")
    if f.size > settings.MAX_UPLOAD_BYTES:
        raise ValidationError(f"{f.name}: files are limited to 10 MB.")
    head = f.read(4096)
    f.seek(0)
    signatures = ALLOWED[ext]
    ok = b"\x00" not in head if signatures is None else head.startswith(signatures)
    expected = mimetypes.guess_type(f.name)[0]
    if expected and f.content_type not in (expected, "application/octet-stream"):
        ok = False
    if not ok:
        raise ValidationError(f"{f.name}: content does not match the file extension.")


def available():
    return bool(settings.CLOUDINARY_URL) or local_storage.enabled()


def store(f, folder):
    """Upload as an authenticated (non-public) asset and return model fields."""
    validate_upload(f)
    if local_storage.enabled():
        public_id = f"{folder}/{uuid.uuid4().hex}/{local_storage.safe_name(f.name)}"
        local_storage.save(f, public_id)
    elif settings.CLOUDINARY_URL:
        public_id = cloudinary.uploader.upload(
            f,
            resource_type="raw",
            type="authenticated",
            public_id=f"{folder}/{uuid.uuid4().hex}{Path(f.name).suffix.lower()}",
        )["public_id"]
    else:
        raise ValidationError("File storage is not configured (set CLOUDINARY_URL).")
    return {
        "cloudinary_public_id": public_id,
        "original_name": f.name[:255],
        "mime_type": f.content_type,
        "size_bytes": f.size,
    }


def signed_url(public_id, seconds=300):
    """Call only after an authorization check."""
    if local_storage.enabled():
        return local_storage.url(public_id, seconds)
    if not settings.CLOUDINARY_URL:
        raise ValidationError("File storage is not configured (set CLOUDINARY_URL).")
    return cloudinary.utils.private_download_url(
        public_id,
        "",
        resource_type="raw",
        type="authenticated",
        expires_at=int(time.time()) + seconds,
    )
