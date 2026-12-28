from django.urls import path

from . import views

urlpatterns = [
    path("", views.ClassList.as_view()),
    path("join/", views.JoinView.as_view()),
    path("without-representative/", views.WithoutRepresentative.as_view()),
    path("<uuid:classroom_id>/representative/", views.AppointRepresentative.as_view()),
    path("<uuid:classroom_id>/code/", views.ClassCodeView.as_view()),
    path("<uuid:classroom_id>/members/", views.MemberList.as_view()),
    path(
        "<uuid:classroom_id>/members/<uuid:member_id>/<str:action>/",
        views.MemberAction.as_view(),
    ),
    path("<uuid:classroom_id>/representatives/", views.RepresentativeList.as_view()),
    path("<uuid:classroom_id>/leave/", views.LeaveView.as_view()),
]
