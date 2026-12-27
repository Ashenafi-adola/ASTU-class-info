from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path

APPS = [
    "accounts",
    "universities",
    "classes",
    "courses",
    "announcements",
    "resources",
    "discussions",
    "notifications",
    "reports",
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", lambda request: JsonResponse({"status": "ok"})),
    *[path(f"api/{name}/", include(f"apps.{name}.urls")) for name in APPS],
]
