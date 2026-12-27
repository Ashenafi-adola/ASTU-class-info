from django.db import transaction
from rest_framework import generics
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import access, files
from apps.common.content import ContentDetail, ContentMixin
from apps.notifications.services import notify_class

from .models import Resource, ResourceFile
from .serializers import ResourceSerializer


class Base(ContentMixin):
    model = Resource
    serializer_class = ResourceSerializer
    search_fields = ("title", "description")

    def get_queryset(self):
        qs = super().get_queryset().prefetch_related("files")
        category = self.request.query_params.get("category")
        return qs.filter(category=category) if category else qs


class ResourceList(Base, generics.ListCreateAPIView):
    @transaction.atomic
    def perform_create(self, serializer):
        classroom = self.classroom()
        access.require_publisher(
            self.request.user, classroom, serializer.validated_data.get("course")
        )
        uploads = self.request.FILES.getlist("files")
        if not 1 <= len(uploads) <= 10:
            raise ValidationError({"files": "Attach between 1 and 10 files."})
        for f in uploads:  # validate everything before uploading anything
            files.validate_upload(f)
        resource = serializer.save(classroom=classroom, uploader=self.request.user)
        for f in uploads:
            ResourceFile.objects.create(
                resource=resource, **files.store(f, "resources")
            )
        notify_class(classroom, "resource", resource, f"New material: {resource.title}")


class ResourceDetail(Base, ContentDetail):
    pass


class FileUrlView(APIView):
    def get(self, request, classroom_id, file_id):
        classroom = access.get_classroom(request.user, classroom_id)
        visible = access.visible_content(
            request.user, classroom, Resource.objects.all()
        )
        f = ResourceFile.objects.filter(pk=file_id, resource__in=visible).first()
        if not f:
            raise NotFound()
        return Response({"url": files.signed_url(f.cloudinary_public_id)})
