from apps.announcements.models import Announcement
from apps.notifications import services, telegram
from apps.notifications.models import TelegramLink


def announce(api, world):
    api(world["rep"]).post(
        f"/api/announcements/{world['room'].id}/", {"title": "t", "content": "c"}
    )


def test_members_are_notified_and_can_mark_read(api, world):
    announce(api, world)
    c = api(world["student"])
    assert c.get("/api/notifications/").data["results"][0]["is_read"] is False
    assert c.post("/api/notifications/read/").status_code == 204
    assert c.get("/api/notifications/").data["results"][0]["is_read"] is True


def test_telegram_code_works_once(world):
    code = services.issue_link_code(world["student"])
    assert services.link_chat(code, 123) == world["student"]
    assert services.link_chat(code, 456) is None
    assert TelegramLink.objects.get(user=world["student"]).telegram_chat_id == 123
    assert services.unlink_chat(123)


def test_telegram_status(api, world):
    c = api(world["student"])
    assert c.get("/api/notifications/telegram/").data == {"connected": False}
    services.link_chat(services.issue_link_code(world["student"]), 123)
    assert c.get("/api/notifications/telegram/").data == {"connected": True}
    assert api(world["rep"]).get("/api/notifications/telegram/").data == {
        "connected": False
    }


def test_telegram_message_is_formatted_and_escaped(api, world):
    api(world["rep"]).post(
        f"/api/announcements/{world['room'].id}/",
        {"title": "<Quiz>", "content": "a & b"},
    )
    text = telegram.announcement(Announcement.objects.get())
    assert "<b>&lt;Quiz&gt;</b>" in text and "a &amp; b" in text


def test_warning_reaches_the_person(api, world, make_user):
    c = api(world["rep"])
    pk = c.post(
        "/api/reports/",
        {
            "target_type": "account",
            "target_id": str(world["student"].id),
            "reason": "Spam",
        },
    ).data["id"]
    api(make_user("boss", is_staff=True)).post(
        f"/api/reports/{pk}/review/", {"action": "warn"}
    )
    notes = api(world["student"]).get("/api/notifications/").data["results"]
    assert notes[0]["message"] == "Warning about your account: Spam"


def test_unread_count(api, world):
    student = api(world["student"])
    api(world["rep"]).post(
        f"/api/announcements/{world['room'].id}/", {"title": "t", "content": "c"}
    )
    assert student.get("/api/notifications/unread/").data == {"count": 1}
    student.post("/api/notifications/read/")
    assert student.get("/api/notifications/unread/").data == {"count": 0}
