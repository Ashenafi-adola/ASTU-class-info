from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from .models import ActivityLog, Report


def log_action(actor, action, target, metadata=None):
    ActivityLog.objects.create(
        actor=actor,
        action=action,
        target_type=target._meta.model_name,
        target_id=target.pk,
        metadata=metadata or {},
    )


def create_report(user, target_type, target_id, reason, details=""):
    from apps.accounts.models import User
    from apps.classes.models import Classroom, Membership
    from apps.common import access
    from apps.courses.models import Course
    from apps.discussions.models import DiscussionMessage

    status = Report.Status.PENDING
    if target_type == "class":
        access.get_classroom(user, target_id)
    elif target_type == "account":
        # Classes the reporter belongs to or teaches in.
        mine = Classroom.objects.filter(
            Q(
                pk__in=Membership.objects.filter(user=user, status="active").values(
                    "classroom_id"
                )
            )
            | Q(pk__in=Course.objects.filter(lecturer=user).values("classroom_id"))
        )
        if not (
            User.objects.filter(pk=target_id, memberships__classroom__in=mine).exists()
            or User.objects.filter(
                pk=target_id, taught_courses__classroom__in=mine
            ).exists()
        ):
            raise NotFound("Account not found.")
    else:
        message = DiscussionMessage.objects.filter(pk=target_id).first()
        if not message or not access.is_member(user, message.classroom):
            raise NotFound("Message not found.")
        if access.is_rep(message.sender, message.classroom):
            status = Report.Status.ESCALATED  # FR-37
    return Report.objects.create(
        reporter=user,
        target_type=target_type,
        target_id=target_id,
        reason=reason,
        details=details,
        status=status,
    )


def message_context(report, size=2):
    """Reported message plus minimal context (FR-31)."""
    from apps.discussions.models import DiscussionMessage

    target = DiscussionMessage.objects.get(pk=report.target_id)
    same = DiscussionMessage.objects.filter(classroom=target.classroom).select_related(
        "sender"
    )
    before = same.filter(created_at__lt=target.created_at).order_by("-created_at")[
        :size
    ]
    after = same.filter(created_at__gt=target.created_at).order_by("created_at")[:size]
    return [
        {
            "id": str(m.id),
            "sender_name": m.sender.full_name,
            "content": m.content,
            "reported": m.pk == target.pk,
        }
        for m in [*reversed(before), target, *after]
    ]


def _warn(report):
    from apps.classes.models import Membership
    from apps.discussions.models import DiscussionMessage
    from apps.notifications.services import warn_users

    if report.target_type == "class":
        ids = Membership.objects.filter(
            classroom_id=report.target_id, role="representative", status="active"
        ).values_list("user_id", flat=True)
        about = "your class"
    elif report.target_type == "account":
        ids, about = [report.target_id], "your account"
    else:
        ids = DiscussionMessage.objects.filter(pk=report.target_id).values_list(
            "sender_id", flat=True
        )
        about = "a message you sent"
    warn_users(list(ids), report, f"Warning about {about}: {report.reason}")


@transaction.atomic
def review(user, report, action):
    """Admin: dismiss, warn, suspend, deactivate, restore. Rep: dismiss, delete, escalate."""
    from apps.accounts.models import User
    from apps.classes.models import Classroom
    from apps.common import access
    from apps.discussions.models import DiscussionMessage
    from apps.discussions.services import broadcast

    report = Report.objects.select_for_update().get(pk=report.pk)
    open_statuses = ("pending", "escalated")
    if not user.is_staff:
        message = DiscussionMessage.objects.filter(pk=report.target_id).first()
        if (
            report.target_type != "message"
            or report.status != "pending"
            or not message
            or not access.is_rep(user, message.classroom)
            or message.sender_id == user.pk
        ):
            raise PermissionDenied("You cannot review this report.")
        if action not in ("dismiss", "delete", "escalate"):
            raise ValidationError("Unknown action.")
    elif action != "restore" and report.status not in open_statuses:
        raise ValidationError("This report is already closed.")

    if action == "delete" and report.target_type == "message":
        message = DiscussionMessage.objects.select_related("sender").get(
            pk=report.target_id
        )
        message.is_deleted = True
        message.save(update_fields=["is_deleted", "updated_at"])
        broadcast(message, "deleted")  # disappears from open chats too
    elif (
        action in ("suspend", "deactivate", "restore")
        and report.target_type != "message"
    ):
        if report.target_type == "class":
            state = {
                "suspend": "suspended",
                "deactivate": "deactivated",
                "restore": "active",
            }
            Classroom.objects.filter(pk=report.target_id).update(status=state[action])
        else:
            User.objects.filter(pk=report.target_id, is_staff=False).update(
                is_active=action == "restore"
            )
    elif action not in ("dismiss", "warn", "escalate"):
        raise ValidationError("That action does not apply to this report.")

    if action == "warn":
        _warn(report)

    report.status = {"dismiss": "dismissed", "escalate": "escalated"}.get(
        action, "resolved"
    )
    report.reviewer = user
    report.reviewed_at = timezone.now()
    report.save()
    log_action(user, f"report.{action}", report)
    return report
