from django.urls import path

from . import views

urlpatterns = [
    path("<uuid:classroom_id>/messages/", views.MessageList.as_view()),
    path("<uuid:classroom_id>/messages/<uuid:pk>/", views.MessageDetail.as_view()),
    path(
        "<uuid:classroom_id>/attachments/<uuid:pk>/url/", views.AttachmentUrl.as_view()
    ),
]
