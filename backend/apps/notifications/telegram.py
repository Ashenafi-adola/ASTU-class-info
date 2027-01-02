"""Telegram delivery and message layout (HTML parse mode: all user text is escaped)."""

import logging
import threading
from html import escape

import requests
from django.conf import settings

log = logging.getLogger(__name__)


def clip(text, limit):
    text = " ".join(text.split()) if limit < 100 else text.strip()
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def size(n):
    return f"{n / 1048576:.1f} MB" if n >= 1048576 else f"{max(1, round(n / 1024))} KB"


def _footer(classroom, course):
    where = f"{course.code} · {course.name}" if course else "Class-wide"
    return f"🎓 {escape(classroom.name)}, section {escape(classroom.section)}\n📘 {escape(where)}"


def announcement(obj):
    return "\n\n".join(
        [
            "📢 <b>New announcement</b>",
            f"<b>{escape(clip(obj.title, 90))}</b>",
            f"<blockquote>{escape(clip(obj.content, 600))}</blockquote>",
            f"{_footer(obj.classroom, obj.course)}\n👤 {escape(obj.author.full_name)}",
        ]
    )


def resource(obj):
    lines = [
        f"📎 {escape(clip(f.original_name, 60))} <i>({size(f.size_bytes)})</i>"
        for f in obj.files.all()
    ]
    parts = [
        "📚 <b>New learning material</b>",
        f"<b>{escape(clip(obj.title, 90))}</b>  ·  {escape(obj.category.title())}",
    ]
    if obj.description:
        parts.append(f"<blockquote>{escape(clip(obj.description, 300))}</blockquote>")
    if lines:
        parts.append("\n".join(lines))
    parts.append(
        f"{_footer(obj.classroom, obj.course)}\n👤 {escape(obj.uploader.full_name)}"
    )
    return "\n\n".join(parts)


def warning(text):
    return f"⚠️ <b>Warning from the administrator</b>\n\n{escape(text)}"


def payload(chat_id, text, path):
    body = {
        "chat_id": chat_id,
        "text": text,
        "parse_mode": "HTML",
        "link_preview_options": {"is_disabled": True},
    }
    url = settings.FRONTEND_URL.rstrip("/") + path
    if url.startswith("https://"):  # Telegram refuses buttons that point at localhost
        body["reply_markup"] = {
            "inline_keyboard": [[{"text": "Open in ASTU Class Info", "url": url}]]
        }
    return body


def _forget(chat_id):
    from django.db import connection

    from .services import deactivate_chat

    try:
        deactivate_chat(chat_id)
    finally:
        if not connection.in_atomic_block:  # this thread opened its own connection
            connection.close()


def _send(chat_ids, text, path):
    url = f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage"
    for chat_id in chat_ids:
        try:
            response = requests.post(url, json=payload(chat_id, text, path), timeout=10)
            if response.status_code == 403:  # blocked by the user
                _forget(chat_id)
                continue
            response.raise_for_status()
        except requests.RequestException as e:
            log.warning(
                "Telegram send failed: %s", type(e).__name__
            )  # never log the token URL


def send_in_background(chat_ids, text, path="/notifications"):
    if settings.TELEGRAM_BOT_TOKEN and chat_ids:
        threading.Thread(target=_send, args=(chat_ids, text, path), daemon=True).start()
