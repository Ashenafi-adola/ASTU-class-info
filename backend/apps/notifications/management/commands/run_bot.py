"""Telegram bot (long polling): python manage.py run_bot"""

import logging

from asgiref.sync import sync_to_async
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import close_old_connections
from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes, filters

from apps.notifications import services

HELP = (
    "👋 Welcome to ASTU Class Info\n\n"
    "To link your account, open Notifications in the app and press Connect Telegram.\n\n"
    "/stop turns notifications off."
)


async def db(func, *args):
    def call():
        close_old_connections()  # long-running process: drop stale connections
        return func(*args)

    return await sync_to_async(call)()


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not context.args:
        await update.message.reply_text(HELP)
        return
    user = await db(services.link_chat, context.args[0], update.effective_chat.id)
    if not user:
        await update.message.reply_text(
            "❌ That link is invalid or expired. Press Connect Telegram in the app again."
        )
        return
    await update.message.reply_text(
        f"✅ Linked. Hi {user.full_name}!\n\nYou will get new announcements and learning "
        "materials here. Send /stop to turn them off."
    )


async def stop(update: Update, context: ContextTypes.DEFAULT_TYPE):
    removed = await db(services.unlink_chat, update.effective_chat.id)
    text = "🔕 Notifications are off." if removed else "No account is linked."
    await update.message.reply_text(text)


async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(HELP)


def build_application(token):
    app = Application.builder().token(token).build()
    for name, handler in (("start", start), ("stop", stop), ("help", help_command)):
        app.add_handler(CommandHandler(name, handler, filters=filters.ChatType.PRIVATE))
    return app


class Command(BaseCommand):
    help = "Run the Telegram bot."

    def handle(self, *args, **options):
        if not settings.TELEGRAM_BOT_TOKEN:
            raise CommandError(
                "Set TELEGRAM_BOT_TOKEN in backend/.env (get it from @BotFather)."
            )
        logging.basicConfig(level=logging.INFO)
        logging.getLogger("httpx").setLevel(
            logging.WARNING
        )  # request URLs contain the token
        self.stdout.write("Bot is running. Press Ctrl+C to stop.")
        build_application(settings.TELEGRAM_BOT_TOKEN).run_polling(
            allowed_updates=[Update.MESSAGE]
        )
