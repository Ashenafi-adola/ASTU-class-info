import pytest
from django.core.cache import cache
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_auth_limit_is_per_visitor_behind_the_proxy(settings):
    settings.PROXY_SECRET = "s3cret"
    cache.clear()

    def login(ip, secret="s3cret"):
        return (
            APIClient()
            .post(
                "/api/accounts/login/",
                {"email": "a@astu.edu.et", "password": "x"},
                HTTP_X_PROXY_SECRET=secret,
                HTTP_X_CLIENT_IP=ip,
            )
            .status_code
        )

    assert [login("10.0.0.1") for _ in range(21)][-1] == 429
    assert login("10.0.0.2") == 401  # another visitor is not blocked

    cache.clear()
    # Without the secret a caller cannot dodge the limit by changing the header.
    assert [login(f"10.0.1.{i}", "wrong") for i in range(21)][-1] == 429
    cache.clear()
