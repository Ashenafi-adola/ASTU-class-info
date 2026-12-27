from django.contrib import admin, messages
from rest_framework.exceptions import ValidationError

from . import services
from .models import Classroom, InvitationCode, Membership


@admin.register(Classroom)
class ClassroomAdmin(admin.ModelAdmin):
    list_display = ["name", "section", "academic_year", "semester", "status"]
    list_filter = ["status"]
    actions = ["archive"]

    @admin.action(description="Archive selected classes (end of semester)")
    def archive(self, request, queryset):
        queryset.filter(status="active").update(status="archived")


@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ["user", "classroom", "role", "status"]
    list_filter = ["role", "status"]
    search_fields = ["user__email", "classroom__name"]
    list_select_related = ["user", "classroom"]
    actions = ["appoint"]

    @admin.action(description="Appoint as replacement representative")
    def appoint(self, request, queryset):
        for member in queryset:
            try:
                services.appoint_representative(
                    request.user, member.classroom_id, member.pk
                )
            except ValidationError as error:
                self.message_user(
                    request, f"{member.user}: {error.detail[0]}", messages.ERROR
                )
            else:
                self.message_user(request, f"{member.user} is now a representative.")


admin.site.register(InvitationCode)
