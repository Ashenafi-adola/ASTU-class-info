from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

from apps.classes.views import ScopedView
from apps.common import access, files

from . import services
from .models import DiscussionMessage, MessageAttachment


class Base(ScopedView):
    def member_class(self):
        classroom = self.classroom()
        access.require_member(self.request.user, classroom)
        return classroom


class MessageList(Base):
    def get(self, request, classroom_id):
        qs = (
            DiscussionMessage.objects.filter(classroom=self.member_class())
            .select_related("sender")
            .prefetch_related("attachments")
        )
        if request.query_params.get("q"):
            qs = qs.filter(
                is_deleted=False, content__icontains=request.query_params["q"]
            )
        paginator = PageNumberPagination()
        reps = services.rep_ids(classroom_id)
        page = paginator.paginate_queryset(qs, request)
        pictures = services.picture_urls({m.sender_id for m in page})
        return paginator.get_paginated_response(
            [services.serialize(m, reps, pictures) for m in page]
        )

    def post(self, request, classroom_id):
        message = services.create_message(
            request.user,
            self.member_class(),
            request.data.get("content", ""),
            request.FILES.getlist("files"),
        )
        return Response(services.serialize(message), status=201)


class MessageDetail(Base):
    def patch(self, request, classroom_id, pk):
        message = services.edit_message(
            request.user, self.member_class(), pk, request.data.get("content")
        )
        return Response(services.serialize(message))

    def delete(self, request, classroom_id, pk):
        services.delete_message(request.user, self.member_class(), pk)
        return Response(status=204)


class AttachmentUrl(Base):
    def get(self, request, classroom_id, pk):
        a = MessageAttachment.objects.filter(
            pk=pk, message__classroom=self.member_class(), message__is_deleted=False
        ).first()
        if not a:
            return Response(status=404)
        return Response({"url": files.signed_url(a.cloudinary_public_id)})
