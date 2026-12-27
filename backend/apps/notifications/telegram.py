import logging
import threading

import requests
from django.conf import settings

log = logging.getLogger(__name__)


def _send(chat_ids, text):
    url = f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage"
    for chat_id in chat_ids:
        try:
            requests.post(
                url, json={"chat_id": chat_id, "text": text}, timeout=10
            ).raise_for_status()
        except requests.RequestException as e:
            log.warning(
                "Telegram send failed: %s", type(e).__name__
            )  # never log the token URL


def send_in_background(chat_ids, text):
    if settings.TELEGRAM_BOT_TOKEN and chat_ids:
        threading.Thread(target=_send, args=(chat_ids, text), daemon=True).start()
