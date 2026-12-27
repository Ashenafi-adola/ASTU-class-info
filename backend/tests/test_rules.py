import pytest
from asgiref.sync import async_to_sync
from channels.testing import WebsocketCommunicator
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from apps.accounts.models import User
from apps.classes import services
from apps.classes.models import InvitationCode
from apps.courses.models import Course
from apps.universities.models import Department, University
from config.asgi import application

pytestmark = pytest.mark.django_db(transaction=True)


def user(name):
    return User.objects.create_user(
        f"{name}@astu.edu.et", "pw-Test-12345", full_name=name, is_email_verified=True
    )


def client(u):
    c = APIClient()
    c.force_authenticate(u)
    return c


@pytest.fixture
def world():
    uni = University.objects.create(name="ASTU", email_domain="astu.edu.et")
    dept = Department.objects.create(university=uni, name="CSE", code="CSE")
    rep, student, lecturer = user("rep"), user("student"), user("lecturer")
    room = services.create_class(
        rep,
        {
            "department": dept,
            "name": "SE",
            "section": "1",
            "academic_year": "2026/27",
            "semester": 1,
        },
    )
    services.join(student, InvitationCode.issue(room, rep)[0])
    course = Course.objects.create(classroom=room, name="DB", code="CSE1")
    services.join(lecturer, InvitationCode.issue(room, rep, course)[0])
    return {
        "rep": rep,
        "student": student,
        "lecturer": lecturer,
        "room": room,
        "course": course,
    }


def ws_connects(u, room):
    async def run():
        ws = WebsocketCommunicator(
            application,
            f"/ws/classes/{room.id}/",
            headers=[(b"origin", b"http://localhost:3000")],
            subprotocols=["bearer", str(AccessToken.for_user(u))],
        )
        ok, _ = await ws.connect()
        await ws.disconnect()
        return ok

    return async_to_sync(run)()


def test_lecturer_is_locked_out_of_discussion(world):
    url = f"/api/discussions/{world['room'].id}/messages/"
    assert client(world["lecturer"]).get(url).status_code == 403
    assert client(world["student"]).post(url, {"content": "hi"}).status_code == 201
    assert not ws_connects(world["lecturer"], world["room"])
    assert ws_connects(world["student"], world["room"])


def test_outsider_cannot_see_class(world):
    url = f"/api/courses/{world['room'].id}/"
    assert client(user("outsider")).get(url).status_code == 404


def test_lecturer_code_is_single_use(world):
    course = Course.objects.create(classroom=world["room"], name="OS", code="CSE2")
    code, _ = InvitationCode.issue(world["room"], world["rep"], course)
    services.join(user("first"), code)
    r = client(user("second")).post("/api/classes/join/", {"code": code})
    assert r.status_code == 400


def test_last_representative_cannot_leave(world):
    r = client(world["rep"]).post(f"/api/classes/{world['room'].id}/leave/")
    assert r.status_code == 400


def test_student_cannot_publish_class_announcement(world):
    r = client(world["student"]).post(
        f"/api/announcements/{world['room'].id}/", {"title": "x", "content": "y"}
    )
    assert r.status_code == 403


def test_lecturer_publishes_only_to_own_course(world):
    url = f"/api/announcements/{world['room'].id}/"
    c = client(world["lecturer"])
    body = {"title": "Quiz", "content": "Monday"}
    assert c.post(url, body).status_code == 403
    assert c.post(url, {**body, "course": str(world["course"].id)}).status_code == 201
    assert client(world["student"]).get("/api/notifications/").data["count"] == 1


@pytest.mark.parametrize("action", ["suspend", "remove"])
def test_blocked_member_cannot_become_lecturer(world, action):
    room, rep, student = world["room"], world["rep"], world["student"]
    member = room.memberships.get(user=student)
    services.manage_member(rep, room, member.pk, action)
    course = Course.objects.create(classroom=room, name="Net", code="CSE3")
    code, _ = InvitationCode.issue(room, rep, course)
    r = client(student).post("/api/classes/join/", {"code": code})
    assert r.status_code == 400
    course.refresh_from_db()
    assert course.lecturer is None


def test_lecturer_cannot_be_reactivated_as_student(world):
    room, rep, student = world["room"], world["rep"], world["student"]
    services.leave(student, room)
    course = Course.objects.create(classroom=room, name="Net", code="CSE3")
    services.join(student, InvitationCode.issue(room, rep, course)[0])
    member = room.memberships.get(user=student)
    url = f"/api/classes/{room.id}/members/{member.pk}/reactivate/"
    assert client(rep).post(url).status_code == 400
    assert (
        client(student).get(f"/api/discussions/{room.id}/messages/").status_code == 403
    )


def admin_user():
    u = user("admin")
    u.is_staff = True
    u.save()
    return u


def test_admin_replaces_a_deactivated_representative(world):
    room, rep = world["room"], world["rep"]
    admin = client(admin_user())
    member = room.memberships.get(user=world["student"])
    url = f"/api/classes/{room.id}/representative/"
    assert (
        admin.post(url, {"member_id": str(member.id)}).status_code == 400
    )  # not needed yet

    rep.is_active = False
    rep.save()
    listed = admin.get("/api/classes/without-representative/").data
    assert [c["id"] for c in listed] == [str(room.id)]
    assert (
        client(world["student"]).post(url, {"member_id": str(member.id)}).status_code
        == 403
    )
    assert admin.post(url, {"member_id": str(member.id)}).status_code == 200
    assert list(services.active_reps(room).values_list("user", flat=True)) == [
        world["student"].id
    ]
    assert room.memberships.get(user=rep).role == "student"


def test_deactivated_representative_does_not_count_when_leaving(world):
    room = world["room"]
    other = room.memberships.get(user=world["student"])
    services.manage_member(world["rep"], room, other.id, "promote")
    world["student"].is_active = False
    world["student"].save()
    assert (
        client(world["rep"]).post(f"/api/classes/{room.id}/leave/").status_code == 400
    )


def test_lecturer_can_report_an_account_in_their_class(world):
    c = client(world["lecturer"])
    body = {"target_type": "account", "reason": "abuse"}

    def report(target):
        return c.post(
            "/api/reports/", {**body, "target_id": str(target.id)}
        ).status_code

    assert report(world["student"]) == 201
    assert report(user("stranger")) == 404
