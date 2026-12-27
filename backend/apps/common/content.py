"""Shared list/create/edit/delete behaviour for announcements and resources."""

from django.db.models import Q
from rest_framework import generics, serializers

from apps.common import access


class ContentMixin:
    search_fields = ("title",)

    def classroom(self):
        return access.get_classroom(self.request.user, self.kwargs["classroom_id"])

    def get_queryset(self):
        qs = access.visible_content(
            self.request.user, self.classroom(), self.model.objects.all()
        )
        params = self.request.query_params
        if params.get("course"):
            qs = qs.filter(
                course_id=serializers.UUIDField().run_validation(params["course"])
            )
        if params.get("q"):
            query = Q()
            for field in self.search_fields:
                query |= Q(**{f"{field}__icontains": params["q"]})
            qs = qs.filter(query)
        return qs


class ContentDetail(ContentMixin, generics.RetrieveUpdateDestroyAPIView):
    def check_edit(self, obj):
        access.require_publisher(self.request.user, obj.classroom, obj.course)

    def perform_update(self, serializer):
        self.check_edit(serializer.instance)
        serializer.validated_data.pop("course", None)  # content cannot be moved
        serializer.save()

    def perform_destroy(self, instance):
        self.check_edit(instance)
        instance.delete()
