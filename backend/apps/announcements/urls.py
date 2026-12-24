from django.urls import path

from . import views

urlpatterns = [
    path("<uuid:classroom_id>/", views.AnnouncementList.as_view()),
    path("<uuid:classroom_id>/<uuid:pk>/", views.AnnouncementDetail.as_view()),
]
