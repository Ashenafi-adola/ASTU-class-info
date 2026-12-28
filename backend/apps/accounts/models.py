from django.contrib.auth.models import (
    AbstractBaseUser,
    BaseUserManager,
    PermissionsMixin,
)
from django.db import models

from apps.common.models import BaseModel


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError("The email field is required.")
        email = self.normalize_email(email).lower()
        full_name = extra.pop("full_name", None)
        if full_name is not None:
            name_parts = full_name.split(maxsplit=1)
            extra.setdefault("first_name", name_parts[0] if name_parts else "")
            extra.setdefault(
                "last_name", name_parts[1] if len(name_parts) > 1 else None
            )
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password, **extra):
        extra.update(is_staff=True, is_superuser=True, is_email_verified=True)
        return self.create_user(email, password, **extra)

    def get_by_natural_key(self, email):
        return self.get(email__iexact=email)


class User(BaseModel, AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        STUDENT = "student"
        TEACHER = "teacher"
        ADMIN = "admin"

    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=150)
    last_name = models.CharField(max_length=150, blank=True, null=True)
    is_email_verified = models.BooleanField(
        default=True
    )  # let the this be true for now it will be changed when email is fully working
    is_active = models.BooleanField(default=True)  # False = suspended/deactivated
    is_staff = models.BooleanField(default=False)  # System Administrator
    telegram = models.CharField(max_length=255, blank=True, default="")
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)

    objects = UserManager()
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name"]

    def clean(self):
        super().clean()
        self.email = self.email.lower()  # the admin bypasses create_user

    def __str__(self):
        return self.email

    @property
    def full_name(self):
        return " ".join(filter(None, [self.first_name, self.last_name]))


class UserProfile(BaseModel):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    student_id = models.CharField(max_length=30, blank=True, null=True, unique=True)
    profile_picture = models.ImageField(upload_to="profile/", blank=True)  # unused
    picture_id = models.CharField(max_length=255, blank=True, default="")  # Cloudinary
