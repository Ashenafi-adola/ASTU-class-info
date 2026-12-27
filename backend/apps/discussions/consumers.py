"""WebSocket chat. The JWT travels as a subprotocol: new WebSocket(url, ["bearer", token])."""

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from rest_framework.exceptions import APIException
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import TokenError

from apps.classes.models import Classroom
from apps.common import access

from . import services


@database_sync_to_async
def authorize(token, classroom_id):
    """Returns (user, classroom) for an active student/representative, else None."""
    auth = JWTAuthentication()
    try:
        user = auth.get_user(auth.get_validated_token(token))
    except (APIException, TokenError):
        return None
    classroom = Classroom.objects.filter(pk=classroom_id).first()
    if not (user.is_email_verified and classroom and access.is_member(user, classroom)):
        return None
    return user, classroom


class DiscussionConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        protocols = self.scope.get("subprotocols", [])
        self.token = (
            protocols[1] if len(protocols) == 2 and protocols[0] == "bearer" else ""
        )
        self.classroom_id = self.scope["url_route"]["kwargs"]["classroom_id"]
        if not await authorize(self.token, self.classroom_id):
            await self.close(code=4403)
            return
        self.group = services.group_name(self.classroom_id)
        await self.channel_layer.group_add(self.group, self.channel_name)
        await self.accept("bearer")

    async def disconnect(self, code):
        if hasattr(self, "group"):
            await self.channel_layer.group_discard(self.group, self.channel_name)

    async def receive_json(self, data, **kwargs):
        context = await authorize(self.token, self.classroom_id)  # recheck every action
        if not context:
            await self.close(code=4403)
            return
        content = data.get("content") if isinstance(data, dict) else None
        if not isinstance(content, str):
            await self.send_json(
                {"kind": "error", "detail": 'Send {"content": "..."}.'}
            )
            return
        try:
            await database_sync_to_async(services.create_message)(*context, content)
        except APIException as e:
            await self.send_json({"kind": "error", "detail": e.detail})

    async def chat_event(self, event):
        # Recheck before every delivery so revoked members stop receiving immediately.
        if not await authorize(self.token, self.classroom_id):
            await self.close(code=4403)
            return
        await self.send_json({"kind": event["kind"], "message": event["message"]})
