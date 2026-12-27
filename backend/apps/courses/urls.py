from django.urls import path

from . import views

urlpatterns = [
    path("<uuid:classroom_id>/", views.CourseList.as_view()),
    path(
        "<uuid:classroom_id>/<uuid:course_id>/lecturer/", views.LecturerView.as_view()
    ),
]
