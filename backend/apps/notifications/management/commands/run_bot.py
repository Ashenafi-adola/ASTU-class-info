"""Telegram bot (long polling): python manage.py run_bot"""

import logging
import re

from asgiref.sync import sync_to_async
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import close_old_connections
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, ReplyKeyboardMarkup, Update
from telegram.ext import (
    Application,
    CallbackQueryHandler,
    CommandHandler,
    ContextTypes,
    MessageHandler,
    filters,
)

from apps.notifications import services, telegram

LINK = "🔗 Link account"
NEWS = "📢 Announcements"
MATERIALS = "📚 Materials"
OFF = "🔕 Turn off"
HELP_BUTTON = "❓ Help"

HELP = (
    "👋 Welcome to ASTU Class Info\n\n"
    "Use the buttons below. Link your account to get new announcements and learning "
    "materials here, and to read the latest ones any time."
)
NOT_LINKED = "Link your account first: press 🔗 Link account."


def menu(linked):
    rows = [[NEWS, MATERIALS], [OFF, HELP_BUTTON]] if linked else [[LINK], [HELP_BUTTON]]
    return ReplyKeyboardMarkup(rows, resize_keyboard=True, is_persistent=True)


async def db(func, *args):
    def call():
        close_old_connections()  # long-running process: drop stale connections
        return func(*args)

    return await sync_to_async(call)()


async def say(update, text, linked=None, **kwargs):
    if linked is not None:
        kwargs["reply_markup"] = menu(linked)
    await update.effective_message.reply_text(text, **kwargs)


async def welcome(update, user):
    await say(
        update,
        f"✅ Linked. Hi {user.full_name}!\n\nNew announcements and materials will arrive here.",
        linked=True,
    )


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    chat = update.effective_chat.id
    if context.args:  # opened from the website's Connect Telegram button
        user = await db(services.link_chat, context.args[0], chat)
        if user:
            await welcome(update, user)
            return
        await say(update, "❌ That link is invalid or expired. You can link by email instead.")
    await say(update, HELP, linked=bool(await db(services.linked_user, chat)))


async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await say(update, HELP, linked=bool(await db(services.linked_user, update.effective_chat.id)))


async def stop(update: Update, context: ContextTypes.DEFAULT_TYPE):
    context.user_data.clear()
    removed = await db(services.unlink_chat, update.effective_chat.id)
    text = "🔕 Notifications are off." if removed else "No account is linked."
    await say(update, text, linked=False)


async def announcements(update, user):
    items = await db(services.latest_announcements, user)
    if not items:
        await say(update, "No announcements yet.")
    for text, path in items:
        body = telegram.payload(update.effective_chat.id, text, path)
        button = body.get("reply_markup")
        markup = (
            InlineKeyboardMarkup(
                [[InlineKeyboardButton(**b) for b in row] for row in button["inline_keyboard"]]
            )
            if button
            else None
        )
        await say(update, text, parse_mode="HTML", reply_markup=markup)


async def materials(update, user):
    items = await db(services.latest_files, user)
    if not items:
        await say(update, "No materials yet.")
        return
    buttons = [
        [InlineKeyboardButton(f"📎 {telegram.clip(name, 50)}", callback_data=f"file:{pk}")]
        for pk, name in items
    ]
    await say(update, "Tap a file to download it:", reply_markup=InlineKeyboardMarkup(buttons))


async def text_message(update: Update, context: ContextTypes.DEFAULT_TYPE):
    chat = update.effective_chat.id
    text = update.effective_message.text.strip()
    if text == HELP_BUTTON:
        await help_command(update, context)
    elif text == OFF:
        await stop(update, context)
    elif text == LINK:
        context.user_data["step"] = "email"
        await say(update, "Type your university email address.")
    elif text in (NEWS, MATERIALS):
        user = await db(services.linked_user, chat)
        if not user:
            await say(update, NOT_LINKED, linked=False)
            return
        await (announcements if text == NEWS else materials)(update, user)
    elif re.fullmatch(r"\d{6}", text):
        user = await db(services.confirm_email_code, chat, text)
        if user:
            context.user_data.clear()
            await welcome(update, user)
        else:
            await say(update, "❌ That code is wrong or expired. Press 🔗 Link account to retry.")
    elif context.user_data.get("step") == "email" and re.fullmatch(r"[^@\s]+@[^@\s]+", text):
        if await db(services.request_email_code, chat, text):
            context.user_data["step"] = "code"
            await say(
                update,
                "If an account uses that address, a 6-digit code is on its way. "
                "Type the code here. Check your spam folder too.",
            )
        else:
            await say(update, "Please wait a while before asking for another code.")
    elif context.user_data.get("step") == "email":
        await say(update, "That doesn't look like an email address. Try again.")
    else:
        await say(update, HELP, linked=bool(await db(services.linked_user, chat)))


async def send_file(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()
    chat = update.effective_chat.id
    user = await db(services.linked_user, chat)
    found = None
    file_id = query.data.removeprefix("file:")
    if user and re.fullmatch(r"[0-9a-f-]{36}", file_id):
        found = await db(services.file_link, user, file_id)
    if not found:
        await say(update, "That file isn't available to you.")
        return
    name, url = found
    if url.startswith("https://"):
        markup = InlineKeyboardMarkup([[InlineKeyboardButton("⬇️ Download", url=url)]])
        await say(update, f"📎 {name}\nThe link expires in 5 minutes.", reply_markup=markup)
    else:  # local development: Telegram refuses buttons that point at localhost
        await say(update, f"📎 {name}\n{url}")


def build_application(token):
    app = Application.builder().token(token).build()
    private = filters.ChatType.PRIVATE
    for name, handler in (("start", start), ("stop", stop), ("help", help_command)):
        app.add_handler(CommandHandler(name, handler, filters=private))
    app.add_handler(MessageHandler(private & filters.TEXT & ~filters.COMMAND, text_message))
    app.add_handler(CallbackQueryHandler(send_file, pattern=r"^file:"))
    return app


class Command(BaseCommand):
    help = "Run the Telegram bot."

    def handle(self, *args, **options):
        if not settings.TELEGRAM_BOT_TOKEN:
            raise CommandError("Set TELEGRAM_BOT_TOKEN in backend/.env (get it from @BotFather).")
        logging.basicConfig(level=logging.INFO)
        logging.getLogger("httpx").setLevel(logging.WARNING)  # request URLs contain the token
        self.stdout.write("Bot is running. Press Ctrl+C to stop.")
        build_application(settings.TELEGRAM_BOT_TOKEN).run_polling(
            allowed_updates=[Update.MESSAGE, Update.CALLBACK_QUERY]
        )
