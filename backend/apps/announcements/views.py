from rest_framework import generics

from apps.common import access
from apps.common.content import ContentDetail, ContentMixin
from apps.notifications.services import notify_class

from .models import Announcement
from .serializers import AnnouncementSerializer


class Base(ContentMixin):
    model = Announcement
    serializer_class = AnnouncementSerializer
    search_fields = ("title", "content")


class AnnouncementList(Base, generics.ListCreateAPIView):
    def perform_create(self, serializer):
        classroom = self.classroom()
        access.require_publisher(self.request.user, classroom,
                                 serializer.validated_data.get("course"))
        obj = serializer.save(classroom=classroom, author=self.request.user)
        notify_class(classroom, "announcement", obj, f"New announcement: {obj.title}")


class AnnouncementDetail(Base, ContentDetail):
    pass
