from apps.accounts.models import UserProfile
from datetime import timedelta

import pytest
from asgiref.sync import async_to_sync
from channels.testing import WebsocketCommunicator
from rest_framework_simplejwt.tokens import AccessToken

from config.asgi import application


def url(world, pk=None):
    base = f"/api/discussions/{world['room'].id}/messages/"
    return f"{base}{pk}/" if pk else base


def connects(token, room):
    async def run():
        ws = WebsocketCommunicator(
            application,
            f"/ws/classes/{room.id}/",
            headers=[(b"origin", b"http://localhost:3000")],
            subprotocols=["bearer", str(token)],
        )
        ok, _ = await ws.connect()
        await ws.disconnect()
        return ok

    return async_to_sync(run)()


def test_lecturer_is_locked_out(api, world):
    assert api(world["lecturer"]).get(url(world)).status_code == 403


@pytest.mark.django_db(transaction=True)
def test_websocket_access(world):
    room = world["room"]
    assert connects(AccessToken.for_user(world["student"]), room)
    assert not connects(AccessToken.for_user(world["lecturer"]), room)
    expired = AccessToken.for_user(world["student"])
    expired.set_exp(lifetime=-timedelta(seconds=1))
    assert not connects(expired, room)


def test_edit_own_message_only(api, world):
    pk = api(world["student"]).post(url(world), {"content": "hi"}).data["id"]
    assert api(world["rep"]).patch(url(world, pk), {"content": "no"}).status_code == 403
    assert (
        api(world["student"]).patch(url(world, pk), {"content": "yo"}).status_code
        == 200
    )


def test_rep_can_delete_and_content_is_hidden(api, world):
    pk = api(world["student"]).post(url(world), {"content": "bad"}).data["id"]
    assert api(world["rep"]).delete(url(world, pk)).status_code == 204
    assert api(world["student"]).get(url(world)).data["results"][0]["content"] == ""


def test_messages_do_not_notify(api, world):
    api(world["student"]).post(url(world), {"content": "hi"})
    assert api(world["rep"]).get("/api/notifications/").data["count"] == 0


def test_messages_carry_the_sender_picture_when_there_is_one(api, world, settings):
    settings.DEBUG, settings.CLOUDINARY_URL = True, ""
    url = f"/api/discussions/{world['room'].id}/messages/"
    client = api(world["student"])
    assert client.post(url, {"content": "hi"}).data["sender_picture"] is None
    UserProfile.objects.update_or_create(
        user=world["student"], defaults={"picture_id": "profiles/a/me.png"}
    )
    assert "/files/" in client.get(url).data["results"][0]["sender_picture"]
