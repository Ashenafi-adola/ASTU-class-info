# ASTU Class Info

A web app for class communication and resource sharing at Adama Science and Technology University.
Each class has courses, announcements, learning materials and a private student discussion.

## Features

| Role | Can do |
|---|---|
| Student | Join a class, read announcements, download materials, chat, search, report, leave |
| Representative | Create a class, manage members and courses, issue invite codes, publish class-wide posts, moderate chat, review message reports |
| Lecturer | Join a course with a one-time code, publish to that course. No access to discussions |
| System Administrator | Review reports, warn, suspend or restore, appoint a missing representative |

Everyone has a profile, in-app notifications, optional Telegram notifications and light or dark mode.

## Tech stack

- **Backend:** Django, Django REST Framework, Channels (WebSockets), PostgreSQL or SQLite, Redis
- **Frontend:** Next.js, React, TypeScript, Tailwind CSS
- **Services:** Cloudinary (files), Brevo (email), Telegram Bot API

## Project layout

```text
backend/
  apps/            accounts, universities, classes, courses, announcements,
                   resources, discussions, notifications, reports, common
  config/          settings, URLs, ASGI
  tests/           cross-app rule tests (each app also has tests.py)
frontend/src/
  app/             pages grouped by role, plus api/ (auth routes and Django proxy)
  components/      UI by area
  context/         auth and theme
  hooks/           data loading
  libs/            API client, sessions, shared types
  proxy.ts         sign-in redirect, token refresh, security headers
```

## Run locally

You need Python 3.12 and Node.js 22.

**Backend**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env
python manage.py migrate
python manage.py seed                # departments, needed to create a class
python manage.py createsuperuser     # System Administrator
python manage.py runserver           # http://localhost:8000, WebSockets included
```

**Frontend** (second terminal)

```bash
cd frontend
cp .env.example .env.local
npm ci
npm run dev                          # http://localhost:3000
```

### Local behaviour without external services

- **Database:** SQLite when `DATABASE_URL` is empty.
- **Email:** verification and reset emails are printed in the backend log when `BREVO_API_KEY` is empty.
  Only addresses in `ALLOWED_EMAIL_DOMAINS` can register.
- **Files:** with `DEBUG=true` and no `CLOUDINARY_URL`, uploads are saved in `backend/media/private`
  and served through expiring links. These files are not moved to Cloudinary later.

The superuser must have a verified email to use the in-app **Administration** page.
Tick it for that user in `/admin/`.

### Telegram notifications

Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME` in `backend/.env`, then run the bot:

```bash
python manage.py run_bot
```

Users connect from the **Notifications** page. The "Open in ASTU Class Info" button appears only when
`FRONTEND_URL` starts with `https://`. Discussion messages never send notifications.

## Run with Docker

```bash
cd backend && cp .env.example .env
docker compose up --build                  # API, PostgreSQL, Redis
docker compose exec web python manage.py seed
docker compose --profile bot up --build    # also starts the bot

cd ../frontend && docker compose up --build
```

## Environment variables

See `backend/.env.example` and `frontend/.env.example` for the full list.

| Variable | Where | Purpose |
|---|---|---|
| `SECRET_KEY` | backend | Long random string |
| `DEBUG` | backend | `false` in production |
| `DATABASE_URL`, `REDIS_URL` | backend | PostgreSQL and the chat channel layer |
| `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` | backend | Backend host name and frontend address |
| `FRONTEND_URL`, `BACKEND_URL` | backend | Links in emails and Telegram; local file links |
| `NUM_PROXIES` | backend | `1` behind a host's reverse proxy |
| `NEXT_PUBLIC_API_URL` | frontend | Backend address used by the browser |
| `API_INTERNAL_URL` | frontend | Backend address used by the Next.js server, if different |
| `PROXY_SECRET` | both | Same long random value, for per-visitor rate limits |
| `TRUST_PROXY_HEADERS` | frontend | `true` only where the host sets the visitor's IP (e.g. Vercel) |

## API

All routes are under `/api/`: `accounts`, `universities`, `classes`, `courses`, `announcements`,
`resources`, `discussions`, `notifications`, `reports`. See each app's `urls.py`.

WebSocket: `/ws/classes/<id>/` with subprotocols `["bearer", <access token>]`.

The browser calls Django through the Next.js proxy, with tokens kept in httpOnly cookies.
File uploads and the chat WebSocket go to Django directly, using a short-lived access token.

Class permissions live in `backend/apps/common/access.py`. Use it for every new endpoint.

## Tests and checks

```bash
cd backend
python manage.py test
python -m pytest tests apps/*/tests.py

cd ../frontend
npm run lint && npm run tsc && npm run build
```

GitHub Actions runs these on every push and pull request.

## Deployment

- **Vercel:** root directory `frontend`. Set the frontend variables before building.
- **Render:** root directory `backend` (Docker). Set the backend variables with `DEBUG=false`.
  `CLOUDINARY_URL` and `BREVO_API_KEY` are needed for uploads and email.
- **Bot:** needs one always-running process. Run only one instance.

Deployment has not been carried out or tested yet.

## Known limitations

- [ ] Cloudinary, real email and Telegram delivery are untested
- [ ] The class page shows only the first page of announcements and resources
- [ ] Editing a resource changes its title only, not its files
- [ ] Replaced profile pictures and deleted files stay in storage
- [ ] Classes can be archived only in the Django admin, and this is not logged
- [ ] Email address changes have no process
- [ ] Telegram and email sending are not on a task queue
- [ ] The 100-user performance target (NFR-04) is not load tested
