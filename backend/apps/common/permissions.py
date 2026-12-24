from rest_framework.permissions import BasePermission


class IsVerified(BasePermission):
    message = "A verified, active account is required."

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_active and u.is_email_verified)


class IsSystemAdmin(IsVerified):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.is_staff
