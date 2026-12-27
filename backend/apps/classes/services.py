"""Business rules that must hold under concurrency: always lock the class row first."""

from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.common.access import require_writable
from apps.courses.models import Course
from apps.reports.services import log_action

from .models import Classroom, InvitationCode, Membership, hash_code

MAX_REPS = 2
MAX_CLASSES_PER_SEMESTER = 2


def lock(classroom_id):
    return Classroom.objects.select_for_update().get(pk=classroom_id)


def active_reps(classroom):
    return classroom.memberships.filter(
        role=Membership.Role.REPRESENTATIVE,
        status=Membership.Status.ACTIVE,
        user__is_active=True,
    )


def _demote_disabled_reps(classroom):
    """A deactivated account must not keep a representative seat, or restoring it
    could leave the class with three."""
    classroom.memberships.filter(
        role=Membership.Role.REPRESENTATIVE, user__is_active=False
    ).update(role=Membership.Role.STUDENT)


def classes_without_representative():
    covered = Membership.objects.filter(
        role="representative", status="active", user__is_active=True
    ).values("classroom_id")
    return Classroom.objects.filter(status__in=["active", "suspended"]).exclude(
        pk__in=covered
    )


@transaction.atomic
def appoint_representative(admin, classroom_id, member_id):
    """FR-35: the System Administrator replaces a missing representative."""
    if not classes_without_representative().filter(pk=classroom_id).exists():
        raise ValidationError("This class does not need a representative.")
    classroom = lock(classroom_id)
    if active_reps(classroom).exists():
        raise ValidationError("This class does not need a representative.")
    member = classroom.memberships.filter(
        pk=member_id,
        status="active",
        user__is_active=True,
        user__is_email_verified=True,
    ).first()
    if not member:
        raise ValidationError("Choose an active, verified member of this class.")
    _demote_disabled_reps(classroom)
    member.role = "representative"
    member.save(update_fields=["role", "updated_at"])
    log_action(admin, "member.appoint", member, {"classroom": str(classroom.pk)})
    return member


@transaction.atomic
def create_class(user, data):
    type(user).objects.select_for_update().get(pk=user.pk)
    term = {"academic_year": data["academic_year"], "semester": data["semester"]}
    if (
        Classroom.objects.filter(created_by=user, **term).count()
        >= MAX_CLASSES_PER_SEMESTER
    ):
        raise ValidationError("You can create at most two classes per semester.")
    if Classroom.objects.filter(
        status="active",
        department=data["department"],
        name=data["name"],
        section=data["section"],
        **term,
    ).exists():
        raise ValidationError("This class already exists.")
    classroom = Classroom.objects.create(created_by=user, **data)
    Membership.objects.create(user=user, classroom=classroom, role="representative")
    return classroom


def _usable_invite(code):
    invite = InvitationCode.objects.filter(code_hash=hash_code(code)).first()
    if not invite:
        raise ValidationError("Invalid or expired code.")
    classroom = lock(invite.classroom_id)
    invite.refresh_from_db()  # re-read after the lock: single-use codes
    if not invite.usable or classroom.status != "active":
        raise ValidationError("Invalid or expired code.")
    return invite, classroom


@transaction.atomic
def join(user, code):
    """The code alone decides the role; the client cannot choose it."""
    invite, classroom = _usable_invite(code)
    member = Membership.objects.filter(user=user, classroom=classroom).first()
    if invite.course_id:
        course = Course.objects.get(pk=invite.course_id)
        if member and member.status == "active":
            raise ValidationError("A class member cannot also lecture in that class.")
        if member and member.status in ("suspended", "removed"):
            raise ValidationError(
                "Suspended or removed members cannot lecture in this class."
            )
        if course.lecturer_id:
            raise ValidationError("This course already has a lecturer.")
        if Course.objects.filter(classroom=classroom, lecturer=user).exists():
            raise ValidationError("You already teach a course in this class.")
        course.lecturer = user
        course.save(update_fields=["lecturer", "updated_at"])
    else:
        if Course.objects.filter(classroom=classroom, lecturer=user).exists():
            raise ValidationError("A lecturer of this class cannot join as a student.")
        if member and member.status in ("suspended", "removed"):
            raise ValidationError("A representative must restore your membership.")
        if member and member.status == "active":
            raise ValidationError("You are already a member.")
        Membership.objects.update_or_create(
            user=user,
            classroom=classroom,
            defaults={"role": "student", "status": "active"},
        )
    invite.use_count += 1
    invite.save(update_fields=["use_count", "updated_at"])
    return classroom


@transaction.atomic
def leave(user, classroom):
    classroom = lock(classroom.pk)
    require_writable(classroom)
    member = classroom.memberships.filter(user=user, status="active").first()
    if not member:
        raise ValidationError("You are not an active member.")
    others = active_reps(classroom).exclude(pk=member.pk)
    if member.role == "representative" and not others.exists():
        raise ValidationError("Appoint another representative before leaving.")
    member.status = "left"
    member.role = "student"
    member.save()


@transaction.atomic
def manage_member(actor, classroom, member_id, action):
    classroom = lock(classroom.pk)
    require_writable(classroom)
    member = classroom.memberships.filter(pk=member_id).first()
    if not member:
        raise ValidationError("Member not found.")
    if action == "promote":
        if member.status != "active":
            raise ValidationError("Only active members can be promoted.")
        if (
            member.role != "representative"
            and active_reps(classroom).count() >= MAX_REPS
        ):
            raise ValidationError("A class can have at most two representatives.")
        _demote_disabled_reps(classroom)
        member.role = "representative"
    elif action in ("suspend", "remove", "reactivate"):
        if member.role == "representative":
            raise ValidationError(
                "Representatives cannot suspend or remove each other."
            )
        if member.user_id == actor.pk:
            raise ValidationError("You cannot do this to yourself.")
        # A member who left can only come back with a new class code.
        allowed = {
            "suspend": ("active",),
            "remove": ("active", "suspended"),
            "reactivate": ("suspended", "removed"),
        }
        if member.status not in allowed[action]:
            raise ValidationError(
                f"You cannot {action} a member who is {member.status}."
            )
        if (
            action == "reactivate"
            and Course.objects.filter(
                classroom=classroom, lecturer_id=member.user_id
            ).exists()
        ):
            raise ValidationError("A lecturer of this class cannot also be a student.")
        member.status = {
            "suspend": "suspended",
            "remove": "removed",
            "reactivate": "active",
        }[action]
    else:
        raise ValidationError("Unknown action.")
    member.save()
    log_action(actor, f"member.{action}", member, {"classroom": str(classroom.pk)})
    return member
