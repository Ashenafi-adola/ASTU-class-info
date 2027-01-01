"""Email over HTTPS (Brevo), because free Render services block SMTP ports."""

import logging

import requests
from django.conf import settings

log = logging.getLogger(__name__)


def send_email(to, subject, text):
    from html import escape

    if not settings.BREVO_API_KEY:
        log.warning("EMAIL (console) to=%s subject=%s\n%s", to, subject, text)
        return True

    # A link in the text becomes a button; the rest becomes the message.
    link = next((w for w in text.split() if w.startswith(("http://", "https://"))), "")
    message = text.replace(link, "").strip().rstrip(":") if link else text
    if link and message.lower().startswith("open to "):
        message = f"Tap the button below to {message[8:]} your account."
    url = escape(link)
    button = (
        f"""
      <p style="margin:28px 0"><a href="{url}" style="background:#19426f;color:#ffffff;
        text-decoration:none;font-weight:bold;padding:13px 28px;border-radius:8px;
        display:inline-block">{escape(subject)}</a></p>
      <p style="font-size:12px;color:#64748b;line-height:1.6">If the button doesn't work,
        copy this link into your browser:<br>
        <a href="{url}" style="color:#19426f;word-break:break-all">{url}</a></p>"""
        if link
        else ""
    )

    html = f"""<!doctype html>
<html><body style="margin:0;padding:24px 12px;background:#f4f7fb;font-family:Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
    style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #dde5ef;border-radius:12px">
    <tr><td style="background:#19426f;color:#ffffff;padding:22px 28px;border-radius:12px 12px 0 0">
      <strong style="font-size:18px">🎓 ASTU Class Info</strong><br>
      <span style="font-size:12px;opacity:.8">ASTU Academic Portal</span>
    </td></tr>
    <tr><td style="padding:28px;color:#17233c">
      <h1 style="margin:0 0 14px;font-size:22px">{escape(subject)}</h1>
      <p style="margin:0;font-size:15px;line-height:1.6">{escape(message)}</p>{button}
    </td></tr>
    <tr><td style="padding:16px 28px;border-top:1px solid #dde5ef;font-size:12px;color:#64748b">
      If you didn't ask for this email, you can safely ignore it.
    </td></tr>
  </table>
</body></html>"""

    try:
        requests.post(
            "https://api.brevo.com/v3/smtp/email",
            timeout=10,
            headers={"api-key": settings.BREVO_API_KEY},
            json={
                "sender": {"name": "ASTU Class Info", "email": settings.EMAIL_FROM},
                "to": [{"email": to}],
                "subject": subject,
                "htmlContent": html,
                "textContent": text,
            },
        ).raise_for_status()
        return True
    except requests.RequestException:
        log.exception("Email delivery failed")
        return False
