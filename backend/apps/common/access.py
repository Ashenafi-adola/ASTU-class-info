"""The single place for class-scoped authorization. Views and consumers call these."""

from rest_framework.exceptions import NotFound, PermissionDenied

from apps.classes.models import Classroom, Membership
from apps.courses.models import Course


def membership(user, classroom):
    return Membership.objects.filter(
        user=user, classroom=classroom, status=Membership.Status.ACTIVE
    ).first()


def is_readable(classroom):
    return classroom.status in (Classroom.Status.ACTIVE, Classroom.Status.ARCHIVED)


def is_member(user, classroom):
    """Active student or representative. Lecturers never pass this check."""
    return is_readable(classroom) and membership(user, classroom) is not None


def is_rep(user, classroom):
    m = membership(user, classroom)
    return is_readable(classroom) and bool(
        m and m.role == Membership.Role.REPRESENTATIVE
    )


def taught_course(user, classroom):
    return Course.objects.filter(classroom=classroom, lecturer=user).first()


def get_classroom(user, classroom_id):
    """404 for outsiders, so class existence is not leaked."""
    classroom = Classroom.objects.filter(pk=classroom_id).first()
    if (
        not classroom
        or not is_readable(classroom)
        or not (membership(user, classroom) or taught_course(user, classroom))
    ):
        raise NotFound("Class not found.")
    return classroom


def require_member(user, classroom):
    if not is_member(user, classroom):
        raise PermissionDenied("Only students and representatives can do this.")


def require_rep(user, classroom):
    if not is_rep(user, classroom):
        raise PermissionDenied("Only class representatives can do this.")


def require_writable(classroom):
    if classroom.status != Classroom.Status.ACTIVE:
        raise PermissionDenied("This class is read-only or unavailable.")


def require_publisher(user, classroom, course):
    """Class-wide content: representatives. Course content: that course's lecturer."""
    require_writable(classroom)
    if course is None:
        require_rep(user, classroom)
    elif course.classroom_id != classroom.id or course.lecturer_id != user.id:
        raise PermissionDenied("Only the assigned lecturer can publish to this course.")


def visible_content(user, classroom, queryset):
    """Members see everything in the class; lecturers only their own course."""
    queryset = queryset.filter(classroom=classroom)
    if is_member(user, classroom):
        return queryset
    return queryset.filter(course__lecturer=user)
