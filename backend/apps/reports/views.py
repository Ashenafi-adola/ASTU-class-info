from django.db.models import Q
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.classes.models import Classroom
from apps.classes.views import ScopedView
from apps.common import access
from apps.common.permissions import IsSystemAdmin
from apps.discussions.models import DiscussionMessage

from . import services
from .models import ActivityLog, Report
from .serializers import ReportSerializer


class ReportCreate(APIView):
    def post(self, request):
        s = ReportSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        report = services.create_report(request.user, **s.validated_data)
        return Response(ReportSerializer(report).data, status=201)


class AdminQueue(generics.ListAPIView):
    permission_classes = [IsSystemAdmin]
    serializer_class = ReportSerializer

    def get_queryset(self):
        if self.request.query_params.get("restorable"):
            rooms = Classroom.objects.filter(
                status__in=["suspended", "deactivated"]
            ).values("pk")
            people = User.objects.filter(is_active=False).values("pk")
            return Report.objects.filter(
                Q(target_type="class", target_id__in=rooms)
                | Q(target_type="account", target_id__in=people),
                status="resolved",
            ).order_by("-reviewed_at")
        return Report.objects.filter(status="escalated") | Report.objects.filter(
            status="pending"
        ).exclude(target_type="message")


class ClassQueue(ScopedView):
    def get(self, request, classroom_id):
        classroom = self.classroom()
        access.require_rep(request.user, classroom)
        ids = (
            DiscussionMessage.objects.filter(classroom=classroom)
            .exclude(sender=request.user)
            .values("pk")
        )
        reports = Report.objects.filter(
            target_type="message", status="pending", target_id__in=ids
        )
        return Response(
            [
                {**ReportSerializer(r).data, "context": services.message_context(r)}
                for r in reports
            ]
        )


class AdminReport(APIView):
    permission_classes = [IsSystemAdmin]

    def get(self, request, pk):
        report = generics.get_object_or_404(Report, pk=pk)
        data = ReportSerializer(report).data
        if report.target_type == "message" and report.status == "escalated":
            data["context"] = services.message_context(report)
            services.log_action(request.user, "report.view_context", report)
        return Response(data)


class ReviewView(APIView):
    def post(self, request, pk):
        report = generics.get_object_or_404(Report, pk=pk)
        report = services.review(request.user, report, request.data.get("action"))
        return Response(ReportSerializer(report).data)


class ActivityList(APIView):
    permission_classes = [IsSystemAdmin]

    def get(self, request):
        return Response(
            list(
                ActivityLog.objects.values(
                    "actor__email", "action", "target_type", "target_id", "created_at"
                )[:200]
            )
        )
