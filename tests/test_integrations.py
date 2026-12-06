from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from app.edge import client_ip, networks
from app.server import make_app


class IntegrationTests(unittest.TestCase):
    def test_trust_boundary(self):
        trusted = networks("10.20.0.2/32, 2001:db8::1/128")
        self.assertEqual(client_ip("192.0.2.1", "198.51.100.1", trusted), "192.0.2.1")
        self.assertEqual(client_ip("10.20.0.2", "bad, 192.0.2.3, 2001:db8::1", trusted), "192.0.2.3")
        self.assertEqual(client_ip("10.20.0.2", "2001:db8::9", trusted), "2001:db8::9")
        for chain in ("", "broken", "10.20.0.2", "192.0.2.1, broken"):
            self.assertIsNone(client_ip("10.20.0.2", chain, trusted))
        with self.assertRaises(ValueError):
            networks("0.0.0.0/0")

    def test_quota_events(self):
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / "security.log"
            origin = "https://form.example.org"
            api = make_app(tmp+"/db", "s"*32, {origin}, limit=1, audit_path=log,
                           trusted_proxies="10.20.0.2")
            with TestClient(api, client=("10.20.0.2", 50000)) as client:
                def issue(visitor):
                    return client.post("/v1/challenge",json={"origin":origin,"action":"contact"},
                                       headers={"X-Forwarded-For":visitor}).status_code
                with patch("app.server.time.time",return_value=1800000000):
                    with ThreadPoolExecutor(4) as pool:
                        statuses=list(pool.map(issue,["192.0.2.3"]*6))
                    self.assertEqual(statuses.count(200),1)
                    self.assertEqual(statuses.count(429),5)
                    self.assertEqual(issue("192.0.2.9"),200)
                    self.assertEqual(issue("broken"),200)
                    self.assertEqual(issue("broken"),429)
                    rows=log.read_text().splitlines()
                    self.assertEqual(len(rows),1)
                    self.assertTrue(rows[0].endswith("event=challenge_rate_limited source_ip=192.0.2.3"))
                with patch("app.server.time.time",return_value=1800000060):
                    self.assertEqual(issue("192.0.2.3"),200)
                    self.assertEqual(issue("192.0.2.3"),429)
                    self.assertEqual(len(log.read_text().splitlines()),2)
                self.assertIn(origin,client.get("/widget").headers["content-security-policy"])

    def test_audit_off_by_default(self):
        with tempfile.TemporaryDirectory() as tmp:
            api=make_app(tmp+"/db","s"*32,{"https://forms.example.org"},limit=1)
            with TestClient(api,client=("192.0.2.12",2000)) as client:
                for expected in [200,429]:
                    self.assertEqual(client.post("/v1/challenge",json={
                        "action":"join","origin":"https://forms.example.org"}).status_code,expected)
            self.assertFalse(any(Path(tmp).glob("*.log")))
