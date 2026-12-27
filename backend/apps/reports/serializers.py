from rest_framework import serializers

from apps.accounts.models import User
from apps.classes.models import Classroom

from .models import Report


class ReportSerializer(serializers.ModelSerializer):
    target_label = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = [
            "id",
            "target_type",
            "target_id",
            "reason",
            "details",
            "status",
            "created_at",
            "target_label",
        ]
        read_only_fields = ["status"]

    def get_target_label(self, report):
        if report.target_type == "class":
            room = Classroom.objects.filter(pk=report.target_id).first()
            return f"{room} ({room.status})" if room else "Deleted class"
        if report.target_type == "account":
            person = User.objects.filter(pk=report.target_id).first()
            if not person:
                return "Deleted account"
            state = "" if person.is_active else " (disabled)"
            return f"{person.full_name} <{person.email}>{state}"
        return "Discussion message"  # content is shown only through the context
