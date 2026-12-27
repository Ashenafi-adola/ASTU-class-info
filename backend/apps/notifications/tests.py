from apps.notifications import services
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
