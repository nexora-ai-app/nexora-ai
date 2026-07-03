"""Tests for translator bug fix — all 5 target languages must produce non-empty output."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ["EXPO_PUBLIC_BACKEND_URL"].rstrip("/") if os.environ.get("EXPO_PUBLIC_BACKEND_URL") else "https://nexora-ai-33.preview.emergentagent.com"
API = f"{BASE_URL}/api"

TEST_EMAIL = "testuser@nexora.ai"
TEST_PASSWORD = "Test1234!"

SOURCE_TEXT = "Olá, este é um teste de tradução para verificar o funcionamento em várias línguas."


@pytest.fixture(scope="module")
def token():
    r = requests.post(f"{API}/auth/login", json={"email": TEST_EMAIL, "password": TEST_PASSWORD}, timeout=15)
    if r.status_code != 200:
        # try signup
        s = requests.post(f"{API}/auth/signup", json={
            "email": f"test_{uuid.uuid4().hex[:8]}@nexora.ai",
            "password": "Test1234!",
            "name": "Test"
        }, timeout=15)
        assert s.status_code == 200, s.text
        return s.json()["token"]
    return r.json()["token"]


@pytest.fixture(scope="module")
def headers(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


LANGUAGES = ["Portuguese", "English", "Spanish", "French", "German"]


@pytest.mark.parametrize("language", LANGUAGES)
def test_translator_language(headers, language):
    """Translator should produce non-empty output for every supported language."""
    payload = {
        "tool_id": "translator",
        "inputs": {"text": SOURCE_TEXT, "language": language},
    }
    r = requests.post(f"{API}/tools/run", json=payload, headers=headers, timeout=90)
    assert r.status_code == 200, f"[{language}] HTTP {r.status_code}: {r.text[:300]}"
    data = r.json()
    output = data.get("output", "")
    assert isinstance(output, str) and len(output.strip()) > 10, \
        f"[{language}] empty/short output: {output!r}"
    assert data.get("language") == language
    assert data.get("tool_id") == "translator"
    assert data.get("history_id"), "history_id missing"
    # brief pause to avoid rate limits
    time.sleep(1)


def test_translator_history_saved(headers):
    """After translator runs, GET /api/history should include the entries."""
    r = requests.get(f"{API}/history", headers=headers, timeout=30)
    assert r.status_code == 200
    tools = r.json().get("tools", [])
    translator_entries = [t for t in tools if t.get("tool_id") == "translator"]
    assert len(translator_entries) >= 5, f"expected >=5 translator entries, got {len(translator_entries)}"
    langs_seen = {t.get("language") for t in translator_entries}
    for l in LANGUAGES:
        assert l in langs_seen, f"language {l} not persisted in history. seen={langs_seen}"


def test_regression_hashtag_generator(headers):
    payload = {"tool_id": "hashtag_generator", "inputs": {"text": "eco-friendly water bottle", "language": "English"}}
    r = requests.post(f"{API}/tools/run", json=payload, headers=headers, timeout=90)
    assert r.status_code == 200, r.text[:300]
    assert len(r.json().get("output", "").strip()) > 20


def test_regression_product_description(headers):
    payload = {"tool_id": "product_description", "inputs": {"text": "wireless noise-cancelling headphones", "language": "English"}}
    r = requests.post(f"{API}/tools/run", json=payload, headers=headers, timeout=90)
    assert r.status_code == 200, r.text[:300]
    assert len(r.json().get("output", "").strip()) > 20
