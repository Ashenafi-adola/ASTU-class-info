from rest_framework import generics

from .models import Department
from .serializers import DepartmentSerializer


class DepartmentList(generics.ListAPIView):
    queryset = Department.objects.filter(university__is_active=True).order_by("name")
    serializer_class = DepartmentSerializer
    pagination_class = None
