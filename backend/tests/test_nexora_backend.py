"""
Nexora AI backend tests - covers auth, chat (SSE), tools, history, push, stripe.
"""
import os
import time
import json
import uuid
import pytest
import requests

BASE_URL = (
    os.environ.get("EXPO_PUBLIC_BACKEND_URL")
    or os.environ.get("EXPO_BACKEND_URL")
    or "https://nexora-ai-33.preview.emergentagent.com"
).rstrip("/")

API = f"{BASE_URL}/api"

# ---- Shared state ----
STATE = {}


@pytest.fixture(scope="session")
def session_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def auth_headers():
    return {"Authorization": f"Bearer {STATE['token']}", "Content-Type": "application/json"}


# ---- Health ----
class TestHealth:
    def test_root(self, session_client):
        r = session_client.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert data.get("service") == "Nexora AI"


# ---- Auth ----
class TestAuth:
    def test_signup_new_user(self, session_client):
        email = f"test_{uuid.uuid4().hex[:8]}@nexora.ai"
        pwd = "Test1234!"
        r = session_client.post(
            f"{API}/auth/signup",
            json={"email": email, "password": pwd, "name": "TEST User"},
        )
        assert r.status_code == 200, r.text
        d = r.json()
        assert "token" in d and "user" in d
        assert d["user"]["email"] == email
        assert d["user"]["premium_active"] is False
        STATE["token"] = d["token"]
        STATE["user_id"] = d["user"]["user_id"]
        STATE["email"] = email
        STATE["password"] = pwd

    def test_signup_duplicate(self, session_client):
        r = session_client.post(
            f"{API}/auth/signup",
            json={"email": STATE["email"], "password": "x", "name": "y"},
        )
        assert r.status_code == 400

    def test_login_wrong_password(self, session_client):
        r = session_client.post(
            f"{API}/auth/login",
            json={"email": STATE["email"], "password": "wrong"},
        )
        assert r.status_code == 401

    def test_login_success(self, session_client):
        r = session_client.post(
            f"{API}/auth/login",
            json={"email": STATE["email"], "password": STATE["password"]},
        )
        assert r.status_code == 200
        d = r.json()
        assert "token" in d
        # Use the login token for subsequent tests
        STATE["token"] = d["token"]

    def test_me_authenticated(self, session_client):
        r = session_client.get(f"{API}/auth/me", headers=auth_headers())
        assert r.status_code == 200
        d = r.json()
        assert d["email"] == STATE["email"]
        assert d["user_id"] == STATE["user_id"]

    def test_me_unauth(self, session_client):
        r = session_client.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_protected_endpoints_unauth(self, session_client):
        for path in ["/chat/conversations", "/history", "/tools/run"]:
            method = "post" if path == "/tools/run" else "get"
            r = getattr(session_client, method)(f"{API}{path}", json={})
            assert r.status_code == 401, f"{path} expected 401 got {r.status_code}"


# ---- Chat SSE ----
class TestChat:
    def test_chat_send_streams(self):
        headers = {"Authorization": f"Bearer {STATE['token']}"}
        with requests.post(
            f"{API}/chat/send",
            json={"text": "Say hi in one short sentence."},
            headers=headers,
            stream=True,
            timeout=60,
        ) as r:
            assert r.status_code == 200, r.text
            assert "text/event-stream" in r.headers.get("content-type", "")
            events = []
            conv_id = None
            got_delta = False
            got_done = False
            for line in r.iter_lines(decode_unicode=True):
                if not line:
                    continue
                if line.startswith("data:"):
                    payload = line[5:].strip()
                    try:
                        obj = json.loads(payload)
                    except Exception:
                        continue
                    events.append(obj)
                    if obj.get("type") == "meta":
                        conv_id = obj.get("conversation_id")
                    if obj.get("type") == "delta":
                        got_delta = True
                    if obj.get("type") == "done":
                        got_done = True
                        break
            assert conv_id, f"No conversation_id received. events={events[:5]}"
            assert got_delta, f"No delta events received. events={events[:5]}"
            assert got_done
            STATE["conv_id"] = conv_id

    def test_list_conversations(self, session_client):
        r = session_client.get(f"{API}/chat/conversations", headers=auth_headers())
        assert r.status_code == 200
        convs = r.json()
        assert isinstance(convs, list)
        assert any(c.get("conversation_id") == STATE["conv_id"] for c in convs)
        # No _id field
        for c in convs:
            assert "_id" not in c

    def test_list_messages(self, session_client):
        r = session_client.get(
            f"{API}/chat/conversations/{STATE['conv_id']}/messages",
            headers=auth_headers(),
        )
        assert r.status_code == 200
        msgs = r.json()
        assert len(msgs) >= 2  # user + assistant
        roles = [m["role"] for m in msgs]
        assert "user" in roles and "assistant" in roles


# ---- Tools ----
TOOLS = [
    "product_description",
    "ads_generator",
    "title_creator",
    "email_generator",
    "translator",
    "hashtag_generator",
    "instagram_post",
    "facebook_post",
    "tiktok_script",
    "marketing_planner",
]


class TestTools:
    @pytest.mark.parametrize("tool_id", TOOLS)
    def test_tool_run(self, session_client, tool_id):
        payload = {
            "tool_id": tool_id,
            "inputs": {"text": "Wireless bluetooth headphones for gym users", "language": "english"},
        }
        r = session_client.post(f"{API}/tools/run", json=payload, headers=auth_headers(), timeout=120)
        assert r.status_code == 200, f"{tool_id} -> {r.status_code} {r.text[:300]}"
        d = r.json()
        assert d.get("tool_id") == tool_id
        assert isinstance(d.get("output"), str) and len(d["output"].strip()) > 20, (
            f"Empty output for {tool_id}: {d.get('output')!r}"
        )
        assert "history_id" in d
        assert "_id" not in d
        STATE.setdefault("history_ids", []).append(d["history_id"])

    def test_unknown_tool(self, session_client):
        r = session_client.post(
            f"{API}/tools/run",
            json={"tool_id": "not_a_tool", "inputs": {"text": "x"}},
            headers=auth_headers(),
        )
        assert r.status_code == 400


# ---- History ----
class TestHistory:
    def test_list_history(self, session_client):
        r = session_client.get(f"{API}/history", headers=auth_headers())
        assert r.status_code == 200
        d = r.json()
        assert "tools" in d and "conversations" in d
        assert len(d["tools"]) >= 1
        assert len(d["conversations"]) >= 1
        for t in d["tools"]:
            assert "_id" not in t

    def test_delete_history(self, session_client):
        if not STATE.get("history_ids"):
            pytest.skip("no history to delete")
        hid = STATE["history_ids"][0]
        r = session_client.delete(f"{API}/history/{hid}", headers=auth_headers())
        assert r.status_code == 200
        # Verify deletion
        r2 = session_client.get(f"{API}/history/{hid}", headers=auth_headers())
        assert r2.status_code == 404


# ---- Push ----
class TestPush:
    def test_register_push(self, session_client):
        r = session_client.post(
            f"{API}/register-push",
            json={"user_id": STATE["user_id"], "platform": "ios", "device_token": "TEST_TOKEN_" + uuid.uuid4().hex},
        )
        assert r.status_code == 201, r.text
        d = r.json()
        assert d.get("status") in ("registered", "queued")


# ---- Stripe ----
class TestStripe:
    def test_checkout_session(self, session_client):
        r = session_client.post(
            f"{API}/stripe/checkout-session",
            json={},
            headers=auth_headers(),
            timeout=30,
        )
        assert r.status_code == 200, r.text
        d = r.json()
        assert "url" in d and "session_id" in d
        assert d["url"].startswith("https://")


# ---- Logout ----
class TestLogout:
    def test_logout(self, session_client):
        r = session_client.post(f"{API}/auth/logout", headers=auth_headers())
        assert r.status_code == 200
