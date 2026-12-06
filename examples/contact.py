"""Run on localhost:8001; set CAPTCHA_SECRET on both servers."""
import json
import os
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

app = FastAPI()


class Contact(BaseModel):
    proof: dict


@app.get("/")
def index():
    return FileResponse(Path(__file__).with_name("contact.html"))


@app.post("/contact")
def contact(data: Contact):
    payload = {"origin": "http://localhost:8001", "action": "contact", "proof": data.proof}
    request = Request("http://localhost:8000/v1/verify", data=json.dumps(payload).encode(),
                      headers={"Content-Type": "application/json",
                               "Authorization": "Bearer " + os.environ["CAPTCHA_SECRET"]})
    try:
        with urlopen(request, timeout=4) as response:
            allowed = json.load(response).get("success") is True
    except (URLError, TimeoutError, ValueError):
        raise HTTPException(503, "Verification unavailable")
    if not allowed:
        raise HTTPException(403, "Verification failed")
    return {"message": "Форма принята"}
