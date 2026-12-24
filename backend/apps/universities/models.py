from django.db import models

from apps.common.models import BaseModel


class University(BaseModel):
    name = models.CharField(max_length=200, unique=True)
    email_domain = models.CharField(max_length=100)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Department(BaseModel):
    university = models.ForeignKey(University, on_delete=models.PROTECT,
                                   related_name="departments")
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=20)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["university", "code"],
                                               name="uniq_dept_code")]

    def __str__(self):
        return self.name
