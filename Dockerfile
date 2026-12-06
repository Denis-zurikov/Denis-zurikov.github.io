FROM python:3.12-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --uid 10001 --create-home captcha && mkdir /data && chown captcha /data
COPY app ./app
USER captcha
ENV CAPTCHA_DB=/data/captcha.sqlite3
EXPOSE 8000
CMD ["uvicorn","app.server:create_app","--factory","--host","0.0.0.0","--port","8000","--no-proxy-headers"]
