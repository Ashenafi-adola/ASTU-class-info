from rest_framework import serializers

from .models import Resource, ResourceFile


class ResourceFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResourceFile
        fields = ["id", "original_name", "mime_type", "size_bytes"]  # no URLs here


class ResourceSerializer(serializers.ModelSerializer):
    files = ResourceFileSerializer(many=True, read_only=True)

    class Meta:
        model = Resource
        fields = [
            "id",
            "course",
            "title",
            "description",
            "category",
            "files",
            "created_at",
        ]
