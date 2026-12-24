from django.urls import path

from . import views

urlpatterns = [
    path("", views.ReportCreate.as_view()),
    path("queue/", views.AdminQueue.as_view()),
    path("activity/", views.ActivityList.as_view()),
    path("class/<uuid:classroom_id>/", views.ClassQueue.as_view()),
    path("<uuid:pk>/", views.AdminReport.as_view()),
    path("<uuid:pk>/review/", views.ReviewView.as_view()),
]
