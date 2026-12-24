from django.db.models import Q
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import access

from . import services
from .models import Classroom, InvitationCode, Membership
from .serializers import ClassroomSerializer, MembershipSerializer


class ClassList(generics.ListCreateAPIView):
    serializer_class = ClassroomSerializer

    def get_queryset(self):
        u = self.request.user
        return Classroom.objects.filter(
            Q(memberships__user=u, memberships__status="active") | Q(courses__lecturer=u),
            status__in=["active", "archived"]).distinct()

    def perform_create(self, serializer):
        serializer.instance = services.create_class(self.request.user, serializer.validated_data)


class JoinView(APIView):
    throttle_scope = "join"

    def post(self, request):
        classroom = services.join(request.user, str(request.data.get("code", "")))
        return Response(ClassroomSerializer(classroom, context={"request": request}).data)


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


class LeaveView(ScopedView):
    def post(self, request, classroom_id):
        services.leave(request.user, self.classroom())
        return Response(status=204)
