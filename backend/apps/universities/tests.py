from django.core.management import call_command

from apps.universities.models import Department, University


def test_seed_can_run_twice(db):
    call_command("seed")
    call_command("seed")
    assert University.objects.count() == 1
    assert Department.objects.count() == 1


def test_departments_need_a_verified_user(api, department, make_user):
    url = "/api/universities/departments/"
    assert api().get(url).status_code == 401
    assert api(make_user("a")).get(url).data[0]["code"] == "CSE"
