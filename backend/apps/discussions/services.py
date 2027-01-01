from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from apps.accounts.models import UserProfile
from apps.classes.models import Membership
from apps.common import access, files
from apps.reports.services import log_action

from .models import DiscussionMessage, MessageAttachment


def group_name(classroom_id):
    return f"class-{classroom_id}"


def rep_ids(classroom_id):
    return set(
        Membership.objects.filter(
            classroom_id=classroom_id, role="representative", status="active"
        ).values_list("user_id", flat=True)
    )


def picture_urls(user_ids):
    """Short-lived picture links for chat avatars, only for people who have a picture."""
    if not files.available():
        return {}
    rows = UserProfile.objects.filter(user_id__in=user_ids).exclude(picture_id="")
    return {
        user_id: files.signed_url(picture_id, seconds=3600)
        for user_id, picture_id in rows.values_list("user_id", "picture_id")
    }


def serialize(m, reps=None, pictures=None):
    deleted = m.is_deleted
    if reps is None:
        reps = rep_ids(m.classroom_id)
    if pictures is None:
        pictures = picture_urls([m.sender_id])
    return {
        "id": str(m.id),
        "sender": str(m.sender_id),
        "sender_name": m.sender.full_name,
        "sender_is_rep": m.sender_id in reps,
        "sender_picture": pictures.get(m.sender_id),
        "content": "" if deleted else m.content,
        "is_deleted": deleted,
        "created_at": m.created_at.isoformat(),
        "updated_at": m.updated_at.isoformat(),
        "attachments": (
            []
            if deleted
            else [
                {"id": str(a.id), "name": a.original_name} for a in m.attachments.all()
            ]
        ),
    }


def broadcast(message, kind):
    """Runs after commit, so only persisted messages are delivered. Redis errors are logged."""
    event = {"type": "chat.event", "kind": kind, "message": serialize(message)}
    transaction.on_commit(
        lambda: async_to_sync(get_channel_layer().group_send)(
            group_name(message.classroom_id), event
        ),
        robust=True,
    )


@transaction.atomic
def create_message(user, classroom, content, uploads=()):
    access.require_member(user, classroom)
    access.require_writable(classroom)
    content = (content or "").strip()
    if not content and not uploads:
        raise ValidationError("The message is empty.")
    if len(content) > 4000 or len(uploads) > 5:
        raise ValidationError("Limit: 4000 characters and 5 attachments.")
    for f in uploads:
        files.validate_upload(f)
    message = DiscussionMessage.objects.create(
        classroom=classroom, sender=user, content=content
    )
    for f in uploads:
        MessageAttachment.objects.create(
            message=message, **files.store(f, "discussions")
        )
    broadcast(message, "created")
    return message


def get_message(user, classroom, pk):
    access.require_member(user, classroom)
    message = DiscussionMessage.objects.filter(
        pk=pk, classroom=classroom, is_deleted=False
    ).first()
    if not message:
        raise NotFound()
    return message


def edit_message(user, classroom, pk, content):
    message = get_message(user, classroom, pk)
    access.require_writable(classroom)
    content = (content or "").strip()
    if message.sender_id != user.id:
        raise PermissionDenied("You can edit only your own messages.")
    if not content or len(content) > 4000:
        raise ValidationError("Messages need 1 to 4000 characters.")
    message.content = content
    message.save(update_fields=["content", "updated_at"])
    broadcast(message, "edited")
    return message


def delete_message(user, classroom, pk):
    message = get_message(user, classroom, pk)
    access.require_writable(classroom)
    if message.sender_id != user.id:
        access.require_rep(user, classroom)
        log_action(user, "message.delete", message)
    message.is_deleted = True  # kept for report review
    message.save(update_fields=["is_deleted", "updated_at"])
    broadcast(message, "deleted")
