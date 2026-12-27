from django.db.models import Q
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.classes.models import InvitationCode
from apps.classes.views import ScopedView
from apps.common import access
from apps.reports.services import log_action

from .models import Course
from .serializers import CourseSerializer


class CourseList(ScopedView):
    def get(self, request, classroom_id):
        classroom = self.classroom()
        courses = classroom.courses.select_related("lecturer")
        if not access.is_member(request.user, classroom):
            courses = courses.filter(lecturer=request.user)
        if q := request.query_params.get("q"):
            courses = courses.filter(Q(name__icontains=q) | Q(code__icontains=q))
        return Response(CourseSerializer(courses, many=True).data)

    def post(self, request, classroom_id):
        classroom = self.classroom()
        access.require_rep(request.user, classroom)
        access.require_writable(classroom)
        s = CourseSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        if classroom.courses.filter(code=s.validated_data["code"]).exists():
            raise ValidationError(
                {"code": "This course code is already used in the class."}
            )
        s.save(classroom=classroom)
        return Response(s.data, status=201)


class LecturerView(ScopedView):
    """POST issues a single-use lecturer code; DELETE removes the current lecturer."""

    def course(self):
        classroom = self.classroom()
        access.require_rep(self.request.user, classroom)
        access.require_writable(classroom)
        course = Course.objects.filter(
            pk=self.kwargs["course_id"], classroom=classroom
        ).first()
        if not course:
            raise ValidationError("Course not found.")
        return classroom, course

    def post(self, request, classroom_id, course_id):
        classroom, course = self.course()
        if course.lecturer_id:
            raise ValidationError("Remove the current lecturer first.")
        code, invite = InvitationCode.issue(classroom, request.user, course)
        return Response({"code": code, "expires_at": invite.expires_at}, status=201)

    def delete(self, request, classroom_id, course_id):
        _, course = self.course()
        course.lecturer = None
        course.save(update_fields=["lecturer", "updated_at"])
        log_action(request.user, "lecturer.remove", course)
        return Response(status=204)
