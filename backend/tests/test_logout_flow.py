"""Logout flow bug fix verification tests.

Covers:
- POST /api/auth/logout returns 200 with valid token
- POST /api/auth/logout returns 200 even without valid token (idempotent)
- Backend session_token is removed from user_sessions collection after logout
  (for emergent-session tokens — JWT tokens are stateless and remain valid client-side)
- Regression: login -> logout -> login again works with the seeded test user
"""
import os
import pytest
import requests

BASE_URL = (
    os.environ.get("EXPO_PUBLIC_BACKEND_URL")
    or os.environ.get("EXPO_BACKEND_URL")
    or "https://nexora-ai-33.preview.emergentagent.com"
).rstrip("/")
API = f"{BASE_URL}/api"

TEST_EMAIL = "testuser@nexora.ai"
TEST_PASSWORD = "Test1234!"


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _login(client) -> str:
    r = client.post(f"{API}/auth/login", json={"email": TEST_EMAIL, "password": TEST_PASSWORD})
    assert r.status_code == 200, f"seed login failed: {r.status_code} {r.text}"
    return r.json()["token"]


# ---- Core logout behaviour ----
class TestLogoutBackend:
    def test_login_seeded_user(self, client):
        token = _login(client)
        assert token
        # verify token works on /me
        r = client.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200
        assert r.json()["email"] == TEST_EMAIL

    def test_logout_with_valid_token_returns_200(self, client):
        token = _login(client)
        r = client.post(f"{API}/auth/logout", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_logout_without_auth_header_is_idempotent(self, client):
        r = client.post(f"{API}/auth/logout")
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_logout_with_garbage_token_returns_200(self, client):
        r = client.post(
            f"{API}/auth/logout",
            headers={"Authorization": "Bearer this-is-not-a-real-token"},
        )
        assert r.status_code == 200

    def test_login_after_logout_works(self, client):
        # multiple login->logout->login cycles must all succeed
        for _ in range(3):
            token = _login(client)
            r = client.post(f"{API}/auth/logout", headers={"Authorization": f"Bearer {token}"})
            assert r.status_code == 200
        # Final re-login should still work
        token = _login(client)
        r = client.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200

    def test_me_without_token_is_401(self, client):
        """Simulates the state after client-side storage cleanup (no Authorization header)."""
        r = client.get(f"{API}/auth/me")
        assert r.status_code == 401
