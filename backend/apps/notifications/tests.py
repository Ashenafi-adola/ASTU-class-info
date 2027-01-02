from types import SimpleNamespace

import pytest
from asgiref.sync import async_to_sync
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.announcements.models import Announcement
from apps.notifications import services, telegram
from apps.notifications.management.commands import run_bot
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


@pytest.fixture
def sent(monkeypatch):
    """The codes that would have been emailed."""
    codes = []
    monkeypatch.setattr(
        services, "send_email", lambda to, subject, text: codes.append(text.split()[3].strip("."))
    )
    return codes


def test_link_by_email_code(world, sent):
    assert services.request_email_code(5, world["student"].email.upper())
    assert services.confirm_email_code(6, sent[0]) is None  # another chat
    assert services.confirm_email_code(5, sent[0]) == world["student"]
    assert services.confirm_email_code(5, sent[0]) is None  # used up
    assert services.linked_user(5) == world["student"]


def test_email_codes_are_limited(world, sent):
    assert services.request_email_code(5, "nobody@astu.edu.et") and sent == []
    assert services.request_email_code(5, world["student"].email) is False  # too soon
    for chat in range(10, 16):
        services.request_email_code(chat, world["student"].email)
    assert len(sent) == 3  # one inbox gets at most three an hour
    wrong = "000000" if sent[-1] != "000000" else "111111"
    for _ in range(services.MAX_ATTEMPTS):
        assert services.confirm_email_code(12, wrong) is None
    assert services.confirm_email_code(12, sent[-1]) is None


def test_files_are_checked_on_every_tap(api, world):
    room = world["room"]
    upload = SimpleUploadedFile("notes.txt", b"hello", content_type="text/plain")
    api(world["rep"]).post(
        f"/api/resources/{room.id}/",
        {"title": "Notes", "category": "lecture", "files": [upload]},
        format="multipart",
    )
    student, lecturer = world["student"], world["lecturer"]
    [(file_id, name)] = services.latest_files(student)
    assert name == "notes.txt" and services.file_link(student, file_id)
    # A class-wide file is not the lecturer's course content.
    assert services.latest_files(lecturer) == []
    assert services.file_link(lecturer, file_id) is None
    room.memberships.filter(user=student).update(status="suspended")
    assert services.latest_files(student) == []
    assert services.file_link(student, file_id) is None


def test_blocking_the_bot_disconnects(world, monkeypatch, settings):
    settings.TELEGRAM_BOT_TOKEN = "t"
    services.link_chat(services.issue_link_code(world["student"]), 77)
    monkeypatch.setattr(
        telegram.requests, "post", lambda *a, **k: SimpleNamespace(status_code=403)
    )
    telegram._send([77], "hi", "/notifications")
    assert services.linked_user(77) is None


@pytest.mark.django_db(transaction=True)
def test_bot_buttons(world, sent):
    replies = []

    async def reply(text, **kwargs):
        replies.append(text)

    context = SimpleNamespace(user_data={}, args=[])

    def press(text):
        message = SimpleNamespace(text=text, reply_text=reply)
        update = SimpleNamespace(effective_chat=SimpleNamespace(id=9), effective_message=message)
        async_to_sync(run_bot.text_message)(update, context)
        return replies[-1]

    assert press(run_bot.NEWS) == run_bot.NOT_LINKED
    press(run_bot.LINK)
    press(world["student"].email)
    assert press(sent[0]).startswith("✅ Linked")
    assert press(run_bot.NEWS) == "No announcements yet."
    assert press(run_bot.MATERIALS) == "No materials yet."
    assert "off" in press(run_bot.OFF)
