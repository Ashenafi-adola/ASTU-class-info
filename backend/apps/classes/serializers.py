from rest_framework import serializers

from apps.common.access import membership, taught_course

from .models import Classroom, Membership


class ClassroomSerializer(serializers.ModelSerializer):
    my_role = serializers.SerializerMethodField()
    semester = serializers.IntegerField(min_value=1, max_value=3)

    class Meta:
        model = Classroom
        fields = [
            "id",
            "department",
            "name",
            "section",
            "academic_year",
            "semester",
            "status",
            "my_role",
        ]
        read_only_fields = ["status"]
        validators = []  # duplicate check lives in services.create_class

    def get_my_role(self, obj):
        user = self.context["request"].user
        m = membership(user, obj)
        return m.role if m else ("lecturer" if taught_course(user, obj) else None)


class MembershipSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name")

    class Meta:
        model = Membership
        fields = ["id", "user", "full_name", "role", "status", "created_at"]


class AppointSerializer(serializers.Serializer):
    member_id = serializers.UUIDField()
