from django.contrib import admin

from .models import Classroom, InvitationCode, Membership


@admin.register(Classroom)
class ClassroomAdmin(admin.ModelAdmin):
    list_display = ["name", "section", "academic_year", "semester", "status"]
    list_filter = ["status"]
    actions = ["archive"]

    @admin.action(description="Archive selected classes (end of semester)")
    def archive(self, request, queryset):
        queryset.filter(status="active").update(status="archived")


admin.site.register([Membership, InvitationCode])
