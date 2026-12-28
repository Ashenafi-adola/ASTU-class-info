import hashlib
import secrets
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from . import telegram
from .models import Notification, TelegramLink, TelegramLinkCode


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


@transaction.atomic
def link_chat(code, chat_id):
    entry = (
        TelegramLinkCode.objects.select_for_update()
        .filter(code_hash=_hash(code), expires_at__gt=timezone.now())
        .first()
    )
    if not entry or not entry.user.is_active:
        return None
    TelegramLink.objects.filter(telegram_chat_id=chat_id).delete()
    TelegramLink.objects.update_or_create(
        user=entry.user, defaults={"telegram_chat_id": chat_id, "is_active": True}
    )
    user = entry.user
    entry.delete()
    return user


def unlink_chat(chat_id):
    return TelegramLink.objects.filter(telegram_chat_id=chat_id).delete()[0] > 0
