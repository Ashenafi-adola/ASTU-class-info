from rest_framework import serializers

from .models import Course


class CourseSerializer(serializers.ModelSerializer):
    lecturer_name = serializers.CharField(
        source="lecturer.full_name", read_only=True, default=None
    )

    class Meta:
        model = Course
        fields = ["id", "name", "code", "description", "lecturer", "lecturer_name"]
        read_only_fields = ["lecturer"]
