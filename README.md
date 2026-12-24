# ASTU Class Info

`backend/` Django, DRF, Channels, Telegram bot. `frontend/` Next.js. Each has its own Docker setup.

## Run locally

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
python manage.py migrate && python manage.py seed
python manage.py createsuperuser      # System Administrator
python manage.py runserver            # ASGI (daphne), WebSockets included
python manage.py run_bot              # second terminal; needs TELEGRAM_BOT_TOKEN

cd ../frontend
cp .env.example .env.local && npm ci && npm run dev
```

## Run with Docker

```bash
cd backend && cp .env.example .env && docker compose up --build
docker compose exec web python manage.py seed
docker compose --profile bot up --build     # also starts the bot
cd ../frontend && docker compose up --build
```

## API

All under `/api/`: `accounts`, `universities`, `classes`, `courses`, `announcements`,
`resources`, `discussions`, `notifications`, `reports`. See each app's `urls.py`.
WebSocket: `/ws/classes/<id>/` with subprotocols `["bearer", <access token>]`.

Authorization lives in `backend/apps/common/access.py`. Use it for every new endpoint.

## Deployment notes

- Vercel: root directory `frontend`, set `NEXT_PUBLIC_API_URL`.
- Render: root directory `backend` (Docker). Set the variables in `.env.example`, `DEBUG=false`.
- The bot needs an always-running process (on Render, a paid background worker).
  Run only one instance. Notifications are sent by the web service, but linking needs the bot.

## Still to do

- [ ] Frontend: publish/upload forms, members, courses, reports, notifications, admin queue,
      profile, message edit/delete/attachments, search, paging, theme toggle
- [ ] Profile picture upload, email change process
- [ ] Appointing a replacement representative has no API (use Django admin)
- [ ] Account-wide warnings are logged but not delivered to the user
- [ ] Move Telegram and email sending to a task queue
- [ ] Tests for reports, uploads, password reset and the bot
- [ ] Store tokens in httpOnly cookies instead of sessionStorage
