from django.contrib import admin

from .models import Resource, ResourceFile

admin.site.register([Resource, ResourceFile])
