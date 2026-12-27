from apps.classes import services
from apps.classes.models import InvitationCode


def member_url(world, user, action):
    member = world["room"].memberships.get(user=user)
    return f"/api/classes/{world['room'].id}/members/{member.pk}/{action}/"


def test_creator_is_representative(world):
    assert world["room"].memberships.get(user=world["rep"]).role == "representative"


def test_duplicate_class_rejected(api, world, make_user):
    room = world["room"]
    r = api(make_user("other")).post(
        "/api/classes/",
        {
            "department": str(room.department_id),
            "name": room.name,
            "section": room.section,
            "academic_year": room.academic_year,
            "semester": room.semester,
        },
    )
    assert r.status_code == 400


def test_last_representative_cannot_leave(api, world):
    r = api(world["rep"]).post(f"/api/classes/{world['room'].id}/leave/")
    assert r.status_code == 400


def test_at_most_two_representatives(api, world, make_user):
    rep = api(world["rep"])
    third = make_user("third")
    services.join(third, InvitationCode.issue(world["room"], world["rep"])[0])
    assert rep.post(member_url(world, world["student"], "promote")).status_code == 200
    assert rep.post(member_url(world, third, "promote")).status_code == 400


def test_new_code_revokes_the_old_one(api, world, make_user):
    old, _ = InvitationCode.issue(world["room"], world["rep"])
    InvitationCode.issue(world["room"], world["rep"])
    r = api(make_user("late")).post("/api/classes/join/", {"code": old})
    assert r.status_code == 400


def test_suspended_student_loses_access(api, world):
    api(world["rep"]).post(member_url(world, world["student"], "suspend"))
    r = api(world["student"]).get(f"/api/courses/{world['room'].id}/")
    assert r.status_code == 404


def test_left_student_cannot_be_reactivated(api, world):
    services.leave(world["student"], world["room"])
    r = api(world["rep"]).post(member_url(world, world["student"], "reactivate"))
    assert r.status_code == 400


def test_left_student_cannot_be_suspended_or_removed(api, world):
    services.leave(world["student"], world["room"])
    rep = api(world["rep"])
    for action in ("suspend", "remove"):
        assert rep.post(member_url(world, world["student"], action)).status_code == 400


def test_suspended_student_can_be_reactivated(api, world):
    rep = api(world["rep"])
    assert rep.post(member_url(world, world["student"], "suspend")).status_code == 200
    assert (
        rep.post(member_url(world, world["student"], "reactivate")).status_code == 200
    )
