from django.core.management.base import BaseCommand

from apps.universities.models import Department, University


class Command(BaseCommand):
    help = "Create ASTU and a starter department."

    def handle(self, *args, **options):
        uni, _ = University.objects.get_or_create(
            name="Adama Science and Technology University",
            defaults={"email_domain": "astu.edu.et"},
        )
        Department.objects.get_or_create(
            university=uni,
            code="CSE",
            defaults={"name": "Computer Science and Engineering"},
        )
        self.stdout.write("Seeded.")
