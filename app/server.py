"""Future CAPTCHA, a single-tenant self-hosted form verification service."""
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .edge import audit_quota, client_ip, networks

STATIC = Path(__file__).parent / "static"
PHOTOS = dict(boat="парусник", bicycle="велосипед", cactus="кактус",
              bus="автобус", headphones="наушники", coffee="чашку кофе")
ID = r"^[A-Za-z0-9_-]{32}$"


class Context(BaseModel):
    origin: str = Field(max_length=250)
    action: str = Field(pattern=r"^[a-zA-Z0-9_-]{1,48}$")


class Proof(BaseModel):
    id: str = Field(pattern=ID)
    choice: str = Field(pattern=ID)
    nonce: int = Field(ge=0, le=2**32-1, strict=True)


class Submission(Context):
    proof: Proof


def make_app(db_path, secret, origins, difficulty=4, ttl=180, limit=30, audit_path="", trusted_proxies=""):
    trusted = networks(trusted_proxies)
    if len(secret) < 32 or not origins or not 1 <= difficulty <= 5:
        raise ValueError("Configure a long CAPTCHA_SECRET and a list of exact CAPTCHA_ORIGINS")
    for origin in origins:
        url = urlsplit(origin)
        if (url.scheme not in ("https", "http") or url.username or url.password
                or not re.fullmatch(r"[a-zA-Z0-9.-]+(:[0-9]+)?", url.netloc)
                or origin != f"{url.scheme}://{url.netloc}"):
            raise ValueError("Origin must be an exact http(s) origin without a trailing slash")

    def connect():
        return sqlite3.connect(db_path, timeout=5)

    with closing(connect()) as db, db:
        db.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS challenges(
            id TEXT PRIMARY KEY, expires INTEGER, origin TEXT, action TEXT,
            solution TEXT, choices TEXT, difficulty INTEGER);
        CREATE INDEX IF NOT EXISTS expiry ON challenges(expires);
        CREATE TABLE IF NOT EXISTS quota(peer TEXT PRIMARY KEY, minute INTEGER, n INTEGER);
        """)

    api = FastAPI(title="Future CAPTCHA", version="0.2.0", docs_url=None, redoc_url=None)

    @api.middleware("http")
    async def headers(request: Request, call_next):
        if request.method == "POST":
            # Bound even chunked requests before the JSON parser sees them.
            body = bytearray()
            async for chunk in request.stream():
                if len(body) + len(chunk) > 4096:
                    return JSONResponse({"error": "body_too_large"}, status_code=413)
                body.extend(chunk)
            request._body = bytes(body)
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        embedded = request.url.path in ("/widget", "/static/game.html")
        parents = "'self'" + (" " + " ".join(sorted(origins)) if embedded else "")
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; "
            f"base-uri 'none'; frame-ancestors {parents}")
        if request.url.path.startswith("/v1/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    @api.post("/v1/challenge")
    def issue(ctx: Context, request: Request):
        if ctx.origin not in origins:
            raise HTTPException(403, "unknown_origin")
        now = int(time.time())
        minute = now // 60
        # Rotate the quota identifier every minute. Never trust raw forwarding headers.
        peer = request.client.host if request.client else ""
        visitor = client_ip(peer, ",".join(request.headers.getlist("x-forwarded-for")), trusted)
        bucket = hmac.new(secret.encode(), f"{minute}:{visitor or peer}".encode(), "sha256").hexdigest()
        with closing(connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM quota WHERE minute < ?", (minute,))
            db.execute("DELETE FROM challenges WHERE expires <= ?", (now,))
            db.execute("INSERT INTO quota VALUES (?,?,1) ON CONFLICT(peer) DO UPDATE SET n=n+1",
                       (bucket, minute))
            count = db.execute("SELECT n FROM quota WHERE peer=?", (bucket,)).fetchone()[0]
            if count > limit:
                if count == limit + 1:
                    audit_quota(audit_path, visitor, now)
                return JSONResponse({"detail":"try_later"}, status_code=429,
                                    headers={"Retry-After": str(60-now%60)})
            names = list(PHOTOS)
            secrets.SystemRandom().shuffle(names)
            choices = {secrets.token_urlsafe(24): name for name in names}
            correct = secrets.choice(list(choices))
            cid = secrets.token_urlsafe(24)
            db.execute("INSERT INTO challenges VALUES (?,?,?,?,?,?,?)",
                       (cid, now+ttl, ctx.origin, ctx.action, correct, json.dumps(choices), difficulty))
        return {"id": cid, "expires": now+ttl, "difficulty": difficulty,
                "prompt": "Выберите " + PHOTOS[choices[correct]], "choices": list(choices)}

    @api.get("/v1/image/{cid}/{choice}")
    def image(cid: str, choice: str):
        if not re.fullmatch(ID, cid) or not re.fullmatch(ID, choice):
            raise HTTPException(404)
        with closing(connect()) as db:
            row = db.execute("SELECT choices FROM challenges WHERE id=? AND expires>?",
                             (cid, int(time.time()))).fetchone()
        name = json.loads(row[0]).get(choice) if row else None
        if name not in PHOTOS:
            raise HTTPException(404)
        return FileResponse(STATIC / "media" / (name+".webp"), media_type="image/webp")

    @api.post("/v1/verify")
    def verify(data: Submission, authorization: str = Header(default="", max_length=1024)):
        if not hmac.compare_digest(authorization.encode(), ("Bearer "+secret).encode()):
            raise HTTPException(401, "unauthorized")
        p = data.proof
        with closing(connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT expires,origin,action,solution,difficulty FROM challenges WHERE id=?",
                             (p.id,)).fetchone()
            if not row:
                return {"success": False}
            db.execute("DELETE FROM challenges WHERE id=?", (p.id,))
            expires, origin, action, correct, zeros = row
            digest = hashlib.sha256(f"{p.id}:{p.choice}:{p.nonce}".encode()).hexdigest()
            ok = (expires > int(time.time()) and origin == data.origin and action == data.action
                  and hmac.compare_digest(correct, p.choice) and digest.startswith("0"*zeros))
        return {"success": ok}

    @api.get("/widget")
    def widget():
        return FileResponse(STATIC / "widget.html")

    @api.get("/")
    def home():
        return FileResponse(STATIC / "demo.html")

    api.mount("/static", StaticFiles(directory=STATIC), name="static")
    return api


def create_app():
    return make_app(os.getenv("CAPTCHA_DB", "captcha.sqlite3"), os.environ["CAPTCHA_SECRET"],
                    set(filter(None, os.environ["CAPTCHA_ORIGINS"].split(","))),
                    int(os.getenv("CAPTCHA_DIFFICULTY", "4")),
                    audit_path=os.getenv("CAPTCHA_AUDIT_LOG", ""),
                    trusted_proxies=os.getenv("CAPTCHA_TRUSTED_PROXIES", ""))
