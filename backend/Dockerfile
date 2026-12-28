FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN SECRET_KEY=build-only python manage.py collectstatic --noinput && useradd -m app && chown -R app /app
USER app
EXPOSE 8000
CMD ["sh", "-c", "python manage.py migrate --noinput || exit 1; echo RUN_BOT=$RUN_BOT; if [ \"$RUN_BOT\" = true ]; then while true; do python manage.py run_bot; sleep 10; done & fi; exec daphne -b 0.0.0.0 -p ${PORT:-8000} config.asgi:application"]