from django.conf import settings
from rest_framework import generics, serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .models import Notification, TelegramLink


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id",
            "classroom",
            "notification_type",
            "reference_id",
            "message",
            "is_read",
            "created_at",
        ]


class NotificationList(generics.ListAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        return Notification.objects.filter(
            recipient=self.request.user,
            classroom__memberships__user=self.request.user,
            classroom__memberships__status="active",
        )


class MarkRead(APIView):
    def post(self, request):
        Notification.objects.filter(recipient=request.user).update(is_read=True)
        return Response(status=204)


class TelegramView(APIView):
    def get(self, request):
        linked = TelegramLink.objects.filter(user=request.user, is_active=True).exists()
        return Response({"connected": linked})

    def post(self, request):
        code = services.issue_link_code(request.user)
        return Response(
            {"url": f"https://t.me/{settings.TELEGRAM_BOT_USERNAME}?start={code}"}
        )

    def delete(self, request):
        TelegramLink.objects.filter(user=request.user).delete()
        return Response(status=204)
