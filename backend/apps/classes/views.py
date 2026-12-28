from django.db.models import Q
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import access
from apps.common.permissions import IsSystemAdmin

from . import services
from .models import Classroom, InvitationCode, Membership
from .serializers import AppointSerializer, ClassroomSerializer, MembershipSerializer


class ClassList(generics.ListCreateAPIView):
    serializer_class = ClassroomSerializer

    def get_queryset(self):
        u = self.request.user
        return Classroom.objects.filter(
            Q(memberships__user=u, memberships__status="active")
            | Q(courses__lecturer=u),
            status__in=["active", "archived"],
        ).distinct()

    def perform_create(self, serializer):
        serializer.instance = services.create_class(
            self.request.user, serializer.validated_data
        )


class JoinView(APIView):
    throttle_scope = "join"

    def post(self, request):
        classroom = services.join(request.user, str(request.data.get("code", "")))
        return Response(
            ClassroomSerializer(classroom, context={"request": request}).data
        )


class ScopedView(APIView):
    def classroom(self):
        return access.get_classroom(self.request.user, self.kwargs["classroom_id"])


class ClassCodeView(ScopedView):
    def post(self, request, classroom_id):
        classroom = self.classroom()
        access.require_rep(request.user, classroom)
        access.require_writable(classroom)
        code, invite = InvitationCode.issue(classroom, request.user)
        return Response({"code": code, "expires_at": invite.expires_at}, status=201)

    def delete(self, request, classroom_id):
        classroom = self.classroom()
        access.require_rep(request.user, classroom)
        classroom.invitations.filter(course=None).update(is_active=False)
        return Response(status=204)


class MemberList(ScopedView):
    def get(self, request, classroom_id):
        classroom = self.classroom()
        access.require_rep(request.user, classroom)
        members = Membership.objects.filter(classroom=classroom).select_related("user")
        return Response(MembershipSerializer(members, many=True).data)


class MemberAction(ScopedView):
    def post(self, request, classroom_id, member_id, action):
        classroom = self.classroom()
        access.require_rep(request.user, classroom)
        member = services.manage_member(request.user, classroom, member_id, action)
        return Response(MembershipSerializer(member).data)


class RepresentativeList(ScopedView):
    """Names only, so anyone in the class (lecturers too) can report a representative."""

    def get(self, request, classroom_id):
        reps = services.active_reps(self.classroom()).select_related("user")
        return Response(
            [{"id": str(m.user_id), "full_name": m.user.full_name} for m in reps]
        )


class LeaveView(ScopedView):
    def post(self, request, classroom_id):
        services.leave(request.user, self.classroom())
        return Response(status=204)


class WithoutRepresentative(APIView):
    permission_classes = [IsSystemAdmin]

    def get(self, request):
        return Response(
            [
                {
                    "id": str(c.pk),
                    "name": str(c),
                    "status": c.status,
                    "candidates": MembershipSerializer(
                        c.memberships.filter(
                            status="active",
                            user__is_active=True,
                            user__is_email_verified=True,
                        ).select_related("user"),
                        many=True,
                    ).data,
                }
                for c in services.classes_without_representative()
            ]
        )


class AppointRepresentative(APIView):
    permission_classes = [IsSystemAdmin]

    def post(self, request, classroom_id):
        s = AppointSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        member = services.appoint_representative(
            request.user, classroom_id, s.validated_data["member_id"]
        )
        return Response(MembershipSerializer(member).data)
