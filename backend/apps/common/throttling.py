from hmac import compare_digest

from django.conf import settings
from rest_framework.throttling import ScopedRateThrottle


class ClientScopedRateThrottle(ScopedRateThrottle):
    """Limits by the visitor's IP, also when the request comes through our Next.js server."""

    def get_ident(self, request):
        secret = settings.PROXY_SECRET
        sent = request.META.get("HTTP_X_PROXY_SECRET", "")
        ip = request.META.get("HTTP_X_CLIENT_IP", "")
        # The IP header is believed only from a caller that knows the shared secret.
        if secret and ip and compare_digest(sent.encode(), secret.encode()):
            return ip
        return super().get_ident(request)
