from django.contrib import admin

from .models import Department, University

admin.site.register([University, Department])
