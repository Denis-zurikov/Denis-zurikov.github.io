import hashlib
import sqlite3
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient
from app.server import make_app


class Verification(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.db = self.tmp.name + "/state"
        self.key = "x"*32
        self.ctx = {"origin":"http://localhost:8001", "action":"contact"}
        self.client = TestClient(make_app(self.db,self.key,{self.ctx["origin"]},1,60,8))
        self.addCleanup(self.client.close)

    def proof(self):
        c = self.client.post("/v1/challenge",json=self.ctx).json()
        with sqlite3.connect(self.db) as db:
            choice = db.execute("SELECT solution FROM challenges WHERE id=?", (c["id"],)).fetchone()[0]
        self.assertEqual(self.client.get("/v1/image/"+c["id"]+"/"+choice).status_code,200)
        nonce=0
        while not hashlib.sha256(f"{c['id']}:{choice}:{nonce}".encode()).hexdigest().startswith("0"):
            nonce+=1
        return dict(id=c["id"],choice=choice,nonce=nonce)

    def check(self,proof,**changes):
        return self.client.post("/v1/verify",json={**self.ctx,"proof":proof,**changes},
                                headers={"Authorization":"Bearer "+self.key}).json()["success"]

    def test_once_even_in_parallel(self):
        p=self.proof()
        with ThreadPoolExecutor(4) as pool:
            self.assertEqual(list(pool.map(lambda _:self.check(p),range(4))).count(True),1)

    def test_wrong_context_answer_and_expiry(self):
        self.assertFalse(self.check(self.proof(),action="signup"))
        self.assertFalse(self.check(self.proof(),origin="http://localhost:1234"))
        p=self.proof()
        self.assertFalse(self.check(dict(p,choice="x"*32)))
        self.assertFalse(self.check(p))
        p=self.proof()
        with sqlite3.connect(self.db) as db: db.execute("UPDATE challenges SET expires=0")
        self.assertFalse(self.check(p))

    def test_secret_and_work(self):
        p=self.proof()
        self.assertEqual(self.client.post("/v1/verify",json={**self.ctx,"proof":p}).status_code,401)
        while hashlib.sha256(f"{p['id']}:{p['choice']}:{p['nonce']}".encode()).hexdigest().startswith("0"):
            p['nonce']+=1
        self.assertFalse(self.check(p))

    def test_limits(self):
        self.assertEqual(self.client.post("/v1/challenge",json={**self.ctx,"origin":"https://unknown.test"}).status_code,403)
        self.assertEqual(self.client.post("/v1/challenge",content=b"x"*5000).status_code,413)
        for _ in range(8): self.assertEqual(self.client.post("/v1/challenge",json=self.ctx).status_code,200)
        self.assertEqual(self.client.post("/v1/challenge",json=self.ctx).status_code,429)
