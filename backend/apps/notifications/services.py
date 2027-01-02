import hashlib
import secrets
from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.accounts.models import User
from apps.announcements.models import Announcement
from apps.classes.models import Classroom
from apps.common import access, files
from apps.common.email import send_email
from apps.resources.models import Resource, ResourceFile

from . import telegram
from .models import Notification, TelegramEmailCode, TelegramLink, TelegramLinkCode


def _chats(user_ids):
    return list(
        TelegramLink.objects.filter(user_id__in=user_ids, is_active=True).values_list(
            "telegram_chat_id", flat=True
        )
    )


def notify_class(classroom, kind, obj, text):
    """Announcements and resources only. Discussion messages never notify (FR-25)."""
    members = classroom.memberships.filter(status="active", user__is_active=True)
    ids = list(members.values_list("user_id", flat=True))
    Notification.objects.bulk_create(
        [
            Notification(
                recipient_id=i,
                classroom=classroom,
                notification_type=kind,
                reference_id=obj.id,
                message=text[:255],
            )
            for i in ids
        ]
    )
    chats = _chats(ids)
    layout = getattr(telegram, kind)
    # Built after commit, when a resource's files are all saved.
    transaction.on_commit(
        lambda: telegram.send_in_background(
            chats, layout(obj), f"/classes/{classroom.pk}"
        )
    )


def warn_users(user_ids, report, text):
    """A personal notice: shown whatever classes the person belongs to."""
    Notification.objects.bulk_create(
        [
            Notification(
                recipient_id=i,
                notification_type="warning",
                reference_id=report.pk,
                message=text[:255],
            )
            for i in user_ids
        ]
    )
    chats = _chats(user_ids)
    transaction.on_commit(
        lambda: telegram.send_in_background(chats, telegram.warning(text))
    )


def _hash(code):
    return hashlib.sha256(code.encode()).hexdigest()


def issue_link_code(user):
    TelegramLinkCode.objects.filter(user=user).delete()
    code = secrets.token_urlsafe(24)
    TelegramLinkCode.objects.create(
        user=user,
        code_hash=_hash(code),
        expires_at=timezone.now() + timedelta(minutes=10),
    )
    return code


def _attach(user, chat_id):
    TelegramLink.objects.filter(telegram_chat_id=chat_id).delete()
    TelegramLink.objects.update_or_create(
        user=user, defaults={"telegram_chat_id": chat_id, "is_active": True}
    )


CODE_MINUTES = 10
MAX_ATTEMPTS = 5


def request_email_code(chat_id, email):
    """Emails a 6-digit code. False only when this chat is asking too often."""
    now = timezone.now()
    TelegramEmailCode.objects.filter(created_at__lt=now - timedelta(days=1)).delete()
    recent = TelegramEmailCode.objects.filter(created_at__gt=now - timedelta(hours=1))
    mine = recent.filter(chat_id=chat_id)
    if mine.count() >= 5 or mine.filter(created_at__gt=now - timedelta(minutes=1)).exists():
        return False
    email = email.strip().lower()
    email_hash = _hash(email)
    user = User.objects.filter(
        email__iexact=email, is_active=True, is_email_verified=True
    ).first()
    # Nobody's inbox gets more than three codes an hour, however many chats ask.
    if recent.filter(email_hash=email_hash).count() >= 3:
        user = None
    code = f"{secrets.randbelow(1_000_000):06d}"
    TelegramEmailCode.objects.create(
        chat_id=chat_id,
        email_hash=email_hash,
        user=user,
        code_hash=_hash(code),
        expires_at=now + timedelta(minutes=CODE_MINUTES),
    )
    if user:
        send_email(
            user.email,
            "Your Telegram linking code",
            f"Your code is {code}. It expires in {CODE_MINUTES} minutes. "
            "Enter it only in the ASTU Class Info bot and never share it.",
        )
    return True


@transaction.atomic
def confirm_email_code(chat_id, code):
    """The linked user, or None. Only the newest code of this chat counts."""
    entry = (
        TelegramEmailCode.objects.select_for_update()
        .filter(chat_id=chat_id)
        .order_by("-created_at")
        .first()
    )
    if not entry or entry.expires_at <= timezone.now() or entry.attempts >= MAX_ATTEMPTS:
        return None
    entry.attempts += 1
    entry.save(update_fields=["attempts"])
    if not entry.user or not entry.user.is_active or entry.code_hash != _hash(code):
        return None
    _attach(entry.user, chat_id)
    entry.expires_at = timezone.now()  # used up; the row still counts for the limits
    entry.save(update_fields=["expires_at"])
    return entry.user


def deactivate_chat(chat_id):
    """The person blocked the bot: stop sending and stop showing Connected."""
    TelegramLink.objects.filter(telegram_chat_id=chat_id).update(is_active=False)


def linked_user(chat_id):
    link = (
        TelegramLink.objects.filter(telegram_chat_id=chat_id, is_active=True)
        .select_related("user")
        .first()
    )
    if link and link.user.is_active and link.user.is_email_verified:
        return link.user
    return None


def _classrooms(user):
    """Classes this person can read right now, as a member or a lecturer."""
    return Classroom.objects.filter(
        Q(memberships__user=user, memberships__status="active") | Q(courses__lecturer=user),
        status__in=["active", "archived"],
    ).distinct()


def _latest(user, model, limit):
    ids = []
    for room in _classrooms(user):
        visible = access.visible_content(user, room, model.objects.all())
        ids += visible.order_by("-created_at").values_list("pk", flat=True)[:limit]
    return model.objects.filter(pk__in=ids).order_by("-created_at")[:limit]


def latest_announcements(user, limit=5):
    rows = _latest(user, Announcement, limit).select_related("classroom", "course", "author")
    return [(telegram.announcement(a), f"/classes/{a.classroom_id}") for a in rows]


def latest_files(user, limit=8):
    resources = _latest(user, Resource, limit).prefetch_related("files")
    return [(str(f.pk), f.original_name) for r in resources for f in r.files.all()][:limit]


def file_link(user, file_id):
    """Checked on every tap, so removed or suspended members get nothing."""
    item = (
        ResourceFile.objects.filter(pk=file_id)
        .select_related("resource__classroom")
        .first()
    )
    if not item:
        return None
    room = item.resource.classroom
    if not _classrooms(user).filter(pk=room.pk).exists():
        return None
    allowed = access.visible_content(user, room, Resource.objects.all())
    if not allowed.filter(pk=item.resource_id).exists():
        return None
    return item.original_name, files.signed_url(item.cloudinary_public_id)


@transaction.atomic
def link_chat(code, chat_id):
    entry = (
        TelegramLinkCode.objects.select_for_update()
        .filter(code_hash=_hash(code), expires_at__gt=timezone.now())
        .first()
    )
    if not entry or not entry.user.is_active:
        return None
    _attach(entry.user, chat_id)
    user = entry.user
    entry.delete()
    return user


def unlink_chat(chat_id):
    return TelegramLink.objects.filter(telegram_chat_id=chat_id).delete()[0] > 0
