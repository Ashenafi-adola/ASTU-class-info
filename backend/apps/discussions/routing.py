from django.urls import path

from .consumers import DiscussionConsumer

websocket_urlpatterns = [
    path("ws/classes/<uuid:classroom_id>/", DiscussionConsumer.as_asgi())
]
