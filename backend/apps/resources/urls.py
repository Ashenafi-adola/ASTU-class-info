from django.urls import path

from . import views

urlpatterns = [
    path("<uuid:classroom_id>/", views.ResourceList.as_view()),
    path("<uuid:classroom_id>/<uuid:pk>/", views.ResourceDetail.as_view()),
    path("<uuid:classroom_id>/files/<uuid:file_id>/url/", views.FileUrlView.as_view()),
]
