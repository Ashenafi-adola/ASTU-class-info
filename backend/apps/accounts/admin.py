from django.contrib import admin

from .models import User, UserProfile


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ["email", "full_name", "is_email_verified", "is_active", "is_staff"]
    search_fields = ["email", "full_name"]
    exclude = ["password"]


admin.site.register(UserProfile)
