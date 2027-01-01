from unittest.mock import patch
from urllib.parse import parse_qs, urlparse

from django.core import signing
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework.test import APIClient, APITestCase

from apps.accounts import tokens
from apps.accounts.models import User, UserProfile

PASSWORD = "Strong-Password-123!"
NEW_PASSWORD = "Another-Secret-456!"
BAD_BODIES = [{}, [], "text", {"token": 5, "uid": "abc", "email": None}]


@override_settings(
    ROOT_URLCONF="apps.accounts.urls",
    ALLOWED_EMAIL_DOMAINS=["astu.edu.et"],
    FRONTEND_URL="http://frontend",
    AUTH_PASSWORD_VALIDATORS=[
        {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    ],
)
class Base(TestCase):
    client_class = APIClient

    def setUp(self):
        cache.clear()  # reset throttle counters
        patcher = patch("apps.accounts.services.send_email")
        self.send_email = patcher.start()
        self.addCleanup(patcher.stop)

    def make_user(self, email="s@astu.edu.et", **extra):
        extra.setdefault("first_name", "Test")
        return User.objects.create_user(email, PASSWORD, **extra)

    def post(self, url, data):
        return self.client.post(url, data, format="json")

    def link_params(self):
        link = self.send_email.call_args.args[2].split()[-1]
        return {k: v[0] for k, v in parse_qs(urlparse(link).query).items()}


class ModelTests(Base):
    def test_create_user_requires_email_and_lowercases_it(self):
        with self.assertRaises(ValueError):
            User.objects.create_user("", PASSWORD)
        self.assertEqual(self.make_user("ABC@ASTU.edu.et").email, "abc@astu.edu.et")

    def test_superuser_flags(self):
        user = User.objects.create_superuser("a@astu.edu.et", PASSWORD, first_name="A")
        self.assertTrue(user.is_staff and user.is_superuser and user.is_email_verified)

    def test_create_user_accepts_legacy_full_name(self):
        user = User.objects.create_user(
            "name@astu.edu.et", PASSWORD, full_name="Test Student"
        )
        self.assertEqual((user.first_name, user.last_name), ("Test", "Student"))

    def test_names_and_clean(self):
        user = User(email="X@ASTU.EDU.ET", first_name="A", last_name="B")
        user.clean()
        self.assertEqual(str(user), "x@astu.edu.et")
        self.assertEqual(user.full_name, "A B")
        user.last_name = None
        self.assertEqual(user.full_name, "A")


class RegisterTests(Base):
    def data(self, **changes):
        return {
            "email": "New@astu.edu.et",
            "first_name": "N",
            "password": PASSWORD,
            "student_id": "ugr/1",
            **changes,
        }

    def test_success(self):
        response = self.post("/register/", self.data(role="admin", is_staff=True))
        self.assertEqual(response.status_code, 201)
        self.assertEqual(set(response.data), {"detail"})
        user = User.objects.get(email="new@astu.edu.et")
        self.assertEqual((user.role, user.is_staff), ("student", False))
        self.assertEqual(user.profile.student_id, "ugr/1")
        self.assertFalse(user.is_email_verified)
        self.assertEqual(
            response.data["detail"], "Check your email to verify your account."
        )
        self.send_email.assert_called_once()

    def test_blank_student_ids_do_not_collide(self):
        for email in ["a@astu.edu.et", "b@astu.edu.et"]:
            r = self.post("/register/", self.data(email=email, student_id=""))
            self.assertEqual(r.status_code, 201)
        self.assertEqual(UserProfile.objects.filter(student_id=None).count(), 2)

    def test_rejections(self):
        user = self.make_user("taken@astu.edu.et")
        UserProfile.objects.create(user=user, student_id="used")
        cases = [
            ({"email": "a@gmail.com"}, "email"),
            ({"email": "TAKEN@astu.edu.et"}, "email"),
            ({"student_id": "used"}, "student_id"),
            ({"password": "123"}, "password"),
            ({"first_name": ""}, "first_name"),
        ]
        for changes, field in cases:
            with self.subTest(changes=changes):
                response = self.post("/register/", self.data(**changes))
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)
        self.send_email.assert_not_called()


class VerificationTests(Base):
    def test_resend_then_verify(self):
        user = self.make_user(is_email_verified=False)
        self.post("/resend-verification/", {"email": " S@astu.edu.et "})
        self.assertEqual(
            self.post("/verify-email/", self.link_params()).status_code, 200
        )
        user.refresh_from_db()
        self.assertTrue(user.is_email_verified)

    def test_resend_is_silent_for_unknown_verified_or_inactive(self):
        self.make_user("v@astu.edu.et", is_email_verified=True)
        self.make_user("i@astu.edu.et", is_active=False)
        for email in ["none@astu.edu.et", "v@astu.edu.et", "i@astu.edu.et"]:
            r = self.post("/resend-verification/", {"email": email})
            self.assertEqual(r.status_code, 200)
        self.send_email.assert_not_called()

    def test_bad_expired_and_deleted_user_tokens(self):
        user = self.make_user()
        token = tokens.verification_token(user)
        with patch("django.core.signing.time.time", return_value=0):
            old = tokens.verification_token(user)
        with self.assertRaises(signing.SignatureExpired):
            tokens.read_verification_token(old)
        for bad in ["junk", old]:
            self.assertEqual(
                self.post("/verify-email/", {"token": bad}).status_code, 400
            )
        user.delete()
        self.assertEqual(self.post("/verify-email/", {"token": token}).status_code, 400)

    def test_malformed_bodies_do_not_crash(self):
        for body in BAD_BODIES:
            with self.subTest(body=body):
                cache.clear()
                self.assertEqual(self.post("/verify-email/", body).status_code, 400)
                self.assertEqual(
                    self.post("/resend-verification/", body).status_code, 200
                )
                self.assertEqual(self.post("/password-reset/", body).status_code, 200)
                self.assertEqual(
                    self.post("/password-reset/confirm/", body).status_code, 400
                )


class PasswordResetTests(Base):
    def request_reset(self):
        user = self.make_user()
        self.post("/password-reset/", {"email": user.email})
        return user, self.link_params()

    def test_reset_once(self):
        user, params = self.request_reset()
        data = {**params, "password": NEW_PASSWORD}
        self.assertEqual(self.post("/password-reset/confirm/", data).status_code, 200)
        user.refresh_from_db()
        self.assertTrue(user.check_password(NEW_PASSWORD))
        self.assertEqual(self.post("/password-reset/confirm/", data).status_code, 400)

    def test_weak_password_and_bad_token(self):
        _, params = self.request_reset()
        r = self.post("/password-reset/confirm/", {**params, "password": "1"})
        self.assertIn("password", r.data)
        r = self.post(
            "/password-reset/confirm/",
            {**params, "token": "bad", "password": NEW_PASSWORD},
        )
        self.assertEqual(r.status_code, 400)

    def test_inactive_user(self):
        user, params = self.request_reset()
        User.objects.filter(pk=user.pk).update(is_active=False)
        r = self.post("/password-reset/confirm/", {**params, "password": NEW_PASSWORD})
        self.assertEqual(r.status_code, 400)
        self.send_email.reset_mock()
        self.post("/password-reset/", {"email": user.email})
        self.send_email.assert_not_called()


class SessionTests(Base):
    def test_login_refresh_logout(self):
        self.make_user()
        login = self.post("/login/", {"email": "S@ASTU.edu.et", "password": PASSWORD})
        self.assertEqual(login.status_code, 200)
        body = {"refresh": login.data["refresh"]}
        refreshed = self.post("/refresh/", body)
        self.assertEqual(refreshed.status_code, 200)
        body = {"refresh": refreshed.data.get("refresh", body["refresh"])}
        self.assertEqual(self.post("/logout/", body).status_code, 200)
        self.assertEqual(self.post("/refresh/", body).status_code, 401)

    def test_wrong_password_and_inactive(self):
        user = self.make_user()
        r = self.post("/login/", {"email": user.email, "password": "wrong"})
        self.assertEqual(r.status_code, 401)
        User.objects.filter(pk=user.pk).update(is_active=False)
        r = self.post("/login/", {"email": user.email, "password": PASSWORD})
        self.assertEqual(r.status_code, 401)


class MeTests(Base):
    def test_requires_login(self):
        self.assertIn(self.client.get("/me/").status_code, [401, 403])

    def test_read_and_update(self):
        user = self.make_user()
        self.client.force_authenticate(user)
        self.assertIsNone(self.client.get("/me/").data["student_id"])  # no profile
        r = self.client.patch(
            "/me/",
            {"role": "admin", "email": "x@astu.edu.et", "is_staff": True},
            format="json",
        )
        self.assertEqual(r.status_code, 200)
        user.refresh_from_db()
        self.assertEqual(
            (user.role, user.email, user.is_staff), ("student", "s@astu.edu.et", False)
        )


@override_settings(ROOT_URLCONF="config.urls")
class AdminTests(Base):
    def test_pages_and_add_user(self):
        admin = User.objects.create_superuser(
            "ad@astu.edu.et", PASSWORD, first_name="Ad"
        )
        self.client.force_login(admin)
        for url in ["user/", "user/add/", f"user/{admin.pk}/change/", "userprofile/"]:
            self.assertEqual(
                self.client.get(f"/admin/accounts/{url}").status_code, 200, url
            )
        response = self.client.post(
            "/admin/accounts/user/add/",
            {
                "email": "N@astu.edu.et",
                "first_name": "N",
                "password1": PASSWORD,
                "password2": PASSWORD,
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 302)
        self.assertTrue(
            User.objects.get(email="n@astu.edu.et").check_password(PASSWORD)
        )


class PictureTests(APITestCase):
    def test_picture_rejects_other_file_types(self):
        user = User.objects.create_user(
            "p@astu.edu.et", "Str0ng!pass99", first_name="P", is_email_verified=True
        )
        self.client.force_authenticate(user)
        upload = SimpleUploadedFile(
            "notes.pdf", b"%PDF-1.4", content_type="application/pdf"
        )
        response = self.client.post("/api/accounts/me/picture/", {"picture": upload})
        self.assertEqual(response.status_code, 400)
        self.assertIsNone(self.client.get("/api/accounts/me/").data["picture_url"])
