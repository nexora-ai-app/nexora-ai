"""
Nexora AI Backend — FastAPI server
- Auth: Emergent Google OAuth + Email/JWT
- AI Chat + AI Tools (GPT-5.2 via emergentintegrations)
- History, Push, Stripe subscription
"""
from fastapi import FastAPI, APIRouter, Depends, HTTPException, Header, Request
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import bcrypt
import jwt
import httpx
import stripe
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Literal
from datetime import datetime, timezone, timedelta

from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# ---------- Config ----------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALG = "HS256"

STRIPE_API_KEY = os.environ.get("STRIPE_API_KEY", "")
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "")
FRONTEND_URL = os.environ.get("FRONTEND_URL", "")
stripe.api_key = STRIPE_API_KEY

PUSH_BASE_URL = "https://integrations.emergentagent.com"
PUSH_KEY = os.environ.get("EMERGENT_PUSH_KEY", "placeholder")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

_push_client = httpx.AsyncClient(
    base_url=PUSH_BASE_URL,
    headers={"X-Push-Key": PUSH_KEY},
    timeout=10.0,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("nexora")

app = FastAPI(title="Nexora AI")
api = APIRouter(prefix="/api")


# ---------- Models ----------
class SignupBody(BaseModel):
    email: EmailStr
    password: str
    name: str


class LoginBody(BaseModel):
    email: EmailStr
    password: str


class GoogleSessionBody(BaseModel):
    session_id: str


class ChatSendBody(BaseModel):
    conversation_id: Optional[str] = None
    text: str


class ToolRunBody(BaseModel):
    tool_id: str
    inputs: dict


class RegisterPushBody(BaseModel):
    user_id: str
    platform: str
    device_token: str


class CheckoutBody(BaseModel):
    price_id: Optional[str] = None  # falls back to internal Premium price via Stripe


# ---------- Helpers ----------
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str = "id") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:16]}"


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def make_jwt(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "iat": now_utc(),
        "exp": now_utc() + timedelta(days=30),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def get_user_by_token(session_token: str) -> Optional[dict]:
    """Support both JWT (email login) and Emergent session_token."""
    # Try JWT first
    try:
        payload = jwt.decode(session_token, JWT_SECRET, algorithms=[JWT_ALG])
        user_id = payload.get("sub")
        if user_id:
            user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
            if user:
                return user
    except jwt.PyJWTError:
        pass

    # Try Emergent session
    session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session:
        return None
    exp = session.get("expires_at")
    if isinstance(exp, datetime):
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < now_utc():
            return None
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    return user


async def require_user(authorization: Optional[str] = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing bearer token")
    token = authorization.split(" ", 1)[1].strip()
    user = await get_user_by_token(token)
    if not user:
        raise HTTPException(401, "Invalid or expired token")
    return user


async def send_push(recipients: List[str], data: dict, idempotency_key: Optional[str] = None):
    if not recipients:
        return
    payload = {"recipients": recipients, "data": data}
    if idempotency_key:
        payload["$idempotency_key"] = idempotency_key
    try:
        resp = await _push_client.post("/api/v1/push/trigger", json=payload)
        if resp.status_code >= 400:
            logger.warning(f"push non-2xx: {resp.status_code} {resp.text[:200]}")
    except Exception as e:
        logger.warning(f"push send failed: {e}")


# ---------- Startup ----------
@app.on_event("startup")
async def _startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.user_sessions.create_index("session_token", unique=True)
    await db.user_sessions.create_index("user_id")
    await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
    await db.conversations.create_index([("user_id", 1), ("updated_at", -1)])
    await db.messages.create_index([("conversation_id", 1), ("created_at", 1)])
    await db.tool_history.create_index([("user_id", 1), ("created_at", -1)])


@app.on_event("shutdown")
async def _shutdown():
    client.close()
    await _push_client.aclose()


# ---------- Auth: Email/Password ----------
@api.post("/auth/signup")
async def signup(body: SignupBody):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(400, "Email already registered")
    user = {
        "user_id": new_id("user"),
        "email": body.email.lower(),
        "name": body.name,
        "picture": None,
        "provider": "email",
        "password_hash": hash_password(body.password),
        "premium_active": False,
        "stripe_customer_id": None,
        "created_at": now_utc(),
    }
    await db.users.insert_one(user)
    token = make_jwt(user["user_id"])
    try:
        await send_push(
            [user["user_id"]],
            {"title": f"Bem-vindo, {user['name']}!", "message": "Comece a criar com o Nexora AI 🚀"},
        )
    except Exception:
        pass
    return {
        "token": token,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "picture": None,
            "premium_active": False,
        },
    }


@api.post("/auth/login")
async def login(body: LoginBody):
    user = await db.users.find_one({"email": body.email.lower()}, {"_id": 0})
    if not user or not user.get("password_hash"):
        raise HTTPException(401, "Invalid credentials")
    if not verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    token = make_jwt(user["user_id"])
    return {
        "token": token,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user.get("name"),
            "picture": user.get("picture"),
            "premium_active": bool(user.get("premium_active")),
        },
    }


# ---------- Auth: Google (Emergent managed) ----------
@api.post("/auth/google-session")
async def google_session(body: GoogleSessionBody):
    """Frontend passes session_id from Emergent auth redirect. Backend calls Emergent to get user info + session_token."""
    async with httpx.AsyncClient(timeout=15.0) as hc:
        r = await hc.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": body.session_id},
        )
        if r.status_code != 200:
            raise HTTPException(401, "Invalid Google session")
        info = r.json()

    email = info["email"].lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": info.get("name"), "picture": info.get("picture")}},
        )
    else:
        user_id = new_id("user")
        await db.users.insert_one(
            {
                "user_id": user_id,
                "email": email,
                "name": info.get("name"),
                "picture": info.get("picture"),
                "provider": "google",
                "password_hash": None,
                "premium_active": False,
                "stripe_customer_id": None,
                "created_at": now_utc(),
            }
        )

    session_token = info["session_token"]
    await db.user_sessions.update_one(
        {"session_token": session_token},
        {
            "$set": {
                "session_token": session_token,
                "user_id": user_id,
                "expires_at": now_utc() + timedelta(days=7),
                "created_at": now_utc(),
            }
        },
        upsert=True,
    )

    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {
        "token": session_token,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user.get("name"),
            "picture": user.get("picture"),
            "premium_active": bool(user.get("premium_active")),
        },
    }


@api.get("/auth/me")
async def me(user: dict = Depends(require_user)):
    return {
        "user_id": user["user_id"],
        "email": user["email"],
        "name": user.get("name"),
        "picture": user.get("picture"),
        "premium_active": bool(user.get("premium_active")),
    }


@api.post("/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        tok = authorization.split(" ", 1)[1].strip()
        await db.user_sessions.delete_one({"session_token": tok})
    return {"ok": True}


# ---------- AI Chat ----------
NEXORA_SYSTEM = (
    "You are Nexora AI, a premium assistant for entrepreneurs, Shopify store owners, "
    "dropshippers, Amazon and Etsy sellers, and small businesses. You help increase sales, "
    "save time, and craft high-converting copy. Be concise, actionable, and specific. "
    "Detect the user's language and respond in the SAME language (Portuguese, English, Spanish, French, German)."
)


@api.post("/chat/conversations")
async def create_conversation(user: dict = Depends(require_user)):
    conv = {
        "conversation_id": new_id("conv"),
        "user_id": user["user_id"],
        "title": "Nova conversa",
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    await db.conversations.insert_one(conv)
    conv.pop("_id", None)
    return conv


@api.get("/chat/conversations")
async def list_conversations(user: dict = Depends(require_user)):
    convs = (
        await db.conversations.find({"user_id": user["user_id"]}, {"_id": 0})
        .sort("updated_at", -1)
        .to_list(200)
    )
    return convs


@api.get("/chat/conversations/{conversation_id}/messages")
async def list_messages(conversation_id: str, user: dict = Depends(require_user)):
    conv = await db.conversations.find_one(
        {"conversation_id": conversation_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    if not conv:
        raise HTTPException(404, "Conversation not found")
    msgs = (
        await db.messages.find({"conversation_id": conversation_id}, {"_id": 0})
        .sort("created_at", 1)
        .to_list(1000)
    )
    return msgs


@api.post("/chat/send")
async def chat_send(body: ChatSendBody, user: dict = Depends(require_user)):
    """Streaming SSE endpoint. Persists user + assistant messages."""
    conversation_id = body.conversation_id
    if not conversation_id:
        conversation_id = new_id("conv")
        await db.conversations.insert_one(
            {
                "conversation_id": conversation_id,
                "user_id": user["user_id"],
                "title": body.text[:60],
                "created_at": now_utc(),
                "updated_at": now_utc(),
            }
        )

    # Save user message
    user_msg = {
        "message_id": new_id("msg"),
        "conversation_id": conversation_id,
        "role": "user",
        "content": body.text,
        "created_at": now_utc(),
    }
    await db.messages.insert_one(user_msg)

    # Load history for context
    history = (
        await db.messages.find({"conversation_id": conversation_id}, {"_id": 0})
        .sort("created_at", 1)
        .to_list(50)
    )
    history_text = "\n".join(
        f"{m['role'].upper()}: {m['content']}" for m in history if m["message_id"] != user_msg["message_id"]
    )
    prompt_text = body.text
    if history_text:
        prompt_text = f"Previous conversation:\n{history_text}\n\nUser: {body.text}"

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=conversation_id,
        system_message=NEXORA_SYSTEM,
    ).with_model("openai", "gpt-5.2")

    async def event_gen():
        # Emit conversation id first
        import json as _json
        yield f"data: {_json.dumps({'type':'meta','conversation_id':conversation_id})}\n\n"
        collected = []
        try:
            async for ev in chat.stream_message(UserMessage(text=prompt_text)):
                if isinstance(ev, TextDelta):
                    collected.append(ev.content)
                    yield f"data: {_json.dumps({'type':'delta','content':ev.content})}\n\n"
                elif isinstance(ev, StreamDone):
                    break
        except Exception as e:
            logger.exception("chat stream failed")
            yield f"data: {_json.dumps({'type':'error','message':str(e)})}\n\n"

        full = "".join(collected)
        await db.messages.insert_one(
            {
                "message_id": new_id("msg"),
                "conversation_id": conversation_id,
                "role": "assistant",
                "content": full,
                "created_at": now_utc(),
            }
        )
        await db.conversations.update_one(
            {"conversation_id": conversation_id},
            {"$set": {"updated_at": now_utc()}},
        )
        yield f"data: {_json.dumps({'type':'done'})}\n\n"

    return StreamingResponse(
        event_gen(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# ---------- AI Tools (non-streaming for simpler integration) ----------
TOOL_PROMPTS = {
    "product_description": "Create a compelling, high-converting product description in {language}. Include hook, benefits, features, and CTA. Product: {input}",
    "ads_generator": "Create 5 high-converting ad copy variations in {language} for the following. Each with headline, primary text, and CTA. Product/offer: {input}",
    "title_creator": "Generate 10 catchy, SEO-optimized titles in {language} for: {input}",
    "email_generator": "Write a professional marketing email in {language} with subject, preview, and body. Purpose: {input}",
    "translator": "You are a professional translator. Translate the following text to {language}. Output ONLY the translation, no explanations, no source text, no notes. Preserve tone and formatting. Text to translate:\n\n{input}",
    "hashtag_generator": "Generate 30 optimized hashtags (mix of high, medium, and niche volume) for: {input}. Group them into 3 sets of 10.",
    "instagram_post": "Create an engaging Instagram post caption in {language} with hook, story, CTA, and hashtags. Topic: {input}",
    "facebook_post": "Create an engaging Facebook post in {language} that drives engagement. Include hook and CTA. Topic: {input}",
    "tiktok_script": "Write a viral 30-60 second TikTok script in {language} with hook, story, and CTA. Format with scene beats. Topic: {input}",
    "marketing_planner": "Create a 4-week marketing plan in {language} for the following business. Weekly goals, content ideas, channels, KPIs. Business: {input}",
}

TOOL_TITLES = {
    "product_description": "Descrição de Produto",
    "ads_generator": "Gerador de Anúncios",
    "title_creator": "Criador de Títulos",
    "email_generator": "Gerador de E-mails",
    "translator": "Tradutor",
    "hashtag_generator": "Gerador de Hashtags",
    "instagram_post": "Post Instagram",
    "facebook_post": "Post Facebook",
    "tiktok_script": "Script TikTok",
    "marketing_planner": "Plano de Marketing",
}


@api.post("/tools/run")
async def tools_run(body: ToolRunBody, user: dict = Depends(require_user)):
    if body.tool_id not in TOOL_PROMPTS:
        raise HTTPException(400, "Unknown tool")

    lang = body.inputs.get("language", "português")
    user_input = body.inputs.get("text", "").strip()
    if not user_input:
        raise HTTPException(400, "Missing 'text' input")

    prompt = TOOL_PROMPTS[body.tool_id].format(language=lang, input=user_input)

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=new_id("tool"),
        system_message=NEXORA_SYSTEM,
    ).with_model("openai", "gpt-5.2")

    # Non-streaming aggregation
    collected = []
    try:
        async for ev in chat.stream_message(UserMessage(text=prompt)):
            if isinstance(ev, TextDelta):
                collected.append(ev.content)
            elif isinstance(ev, StreamDone):
                break
    except Exception as e:
        logger.exception("tool run failed")
        raise HTTPException(500, f"AI error: {e}")

    output = "".join(collected).strip()

    entry = {
        "history_id": new_id("hist"),
        "user_id": user["user_id"],
        "tool_id": body.tool_id,
        "tool_title": TOOL_TITLES.get(body.tool_id, body.tool_id),
        "input": user_input,
        "language": lang,
        "output": output,
        "created_at": now_utc(),
    }
    await db.tool_history.insert_one(entry)
    entry.pop("_id", None)
    return entry


# ---------- History ----------
@api.get("/history")
async def list_history(user: dict = Depends(require_user)):
    tools = (
        await db.tool_history.find({"user_id": user["user_id"]}, {"_id": 0})
        .sort("created_at", -1)
        .to_list(200)
    )
    convs = (
        await db.conversations.find({"user_id": user["user_id"]}, {"_id": 0})
        .sort("updated_at", -1)
        .to_list(200)
    )
    return {"tools": tools, "conversations": convs}


@api.get("/history/{history_id}")
async def get_history_item(history_id: str, user: dict = Depends(require_user)):
    item = await db.tool_history.find_one(
        {"history_id": history_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    if not item:
        raise HTTPException(404, "Not found")
    return item


@api.delete("/history/{history_id}")
async def delete_history_item(history_id: str, user: dict = Depends(require_user)):
    await db.tool_history.delete_one({"history_id": history_id, "user_id": user["user_id"]})
    return {"ok": True}


# ---------- Push ----------
@api.post("/register-push", status_code=201)
async def register_push(body: RegisterPushBody):
    """Register a device push token. Deploy-time key auto-set by deployer."""
    try:
        resp = await _push_client.post(
            "/api/v1/push/users/register", json=body.model_dump()
        )
        if resp.status_code == 401:
            # Placeholder key in preview → queue silently so mobile flow doesn't crash
            logger.info("push register queued (key not yet provisioned)")
            return {"status": "queued"}
        if resp.status_code >= 500:
            logger.warning("push provider 5xx — queueing")
            return {"status": "queued"}
        resp.raise_for_status()
    except Exception as e:
        logger.warning(f"push register failed: {e}")
        return {"status": "queued"}
    return {"status": "registered"}


# ---------- Stripe ----------
@api.post("/stripe/checkout-session")
async def create_checkout(body: CheckoutBody, user: dict = Depends(require_user)):
    if not STRIPE_API_KEY:
        raise HTTPException(500, "Stripe not configured")

    try:
        # Ensure customer
        customer_id = user.get("stripe_customer_id")
        if not customer_id:
            cust = stripe.Customer.create(
                email=user["email"], metadata={"user_id": user["user_id"]}
            )
            customer_id = cust.id
            await db.users.update_one(
                {"user_id": user["user_id"]},
                {"$set": {"stripe_customer_id": customer_id}},
            )

        # Create a price on the fly if none provided (test-mode convenience)
        price_id = body.price_id
        if not price_id:
            price = stripe.Price.create(
                unit_amount=1990,
                currency="usd",
                recurring={"interval": "month"},
                product_data={"name": "Nexora AI Premium"},
            )
            price_id = price.id

        session = stripe.checkout.Session.create(
            customer=customer_id,
            mode="subscription",
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=f"{FRONTEND_URL}/billing/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{FRONTEND_URL}/billing/cancel",
            metadata={"user_id": user["user_id"]},
            subscription_data={"metadata": {"user_id": user["user_id"]}},
        )
        return {"url": session.url, "session_id": session.id}
    except stripe.error.AuthenticationError:
        logger.warning("Stripe key not provisioned yet")
        raise HTTPException(
            503,
            "Payments em configuração. Assine após o deploy (chave Stripe será provisionada).",
        )
    except stripe.error.StripeError as e:
        logger.exception("stripe error")
        raise HTTPException(502, f"Stripe error: {e.user_message or str(e)}")


@api.post("/stripe/webhook")
async def stripe_webhook(request: Request):
    payload = await request.body()
    sig = request.headers.get("stripe-signature")
    try:
        if STRIPE_WEBHOOK_SECRET and STRIPE_WEBHOOK_SECRET != "whsec_placeholder":
            event = stripe.Webhook.construct_event(payload, sig, STRIPE_WEBHOOK_SECRET)
        else:
            import json as _json
            event = _json.loads(payload)
    except Exception as e:
        raise HTTPException(400, f"webhook error: {e}")

    etype = event["type"]
    obj = event["data"]["object"]

    if etype == "checkout.session.completed" and obj.get("mode") == "subscription":
        sub = stripe.Subscription.retrieve(obj["subscription"])
        await db.users.update_one(
            {"stripe_customer_id": obj["customer"]},
            {
                "$set": {
                    "stripe_subscription_id": sub["id"],
                    "stripe_subscription_status": sub["status"],
                    "premium_active": sub["status"] in ["trialing", "active"],
                }
            },
        )
    elif etype in ["customer.subscription.updated", "customer.subscription.deleted"]:
        await db.users.update_one(
            {"stripe_customer_id": obj["customer"]},
            {
                "$set": {
                    "stripe_subscription_id": obj["id"],
                    "stripe_subscription_status": obj["status"],
                    "premium_active": obj["status"] in ["trialing", "active"],
                }
            },
        )
    elif etype == "invoice.payment_failed":
        await db.users.update_one(
            {"stripe_customer_id": obj["customer"]},
            {"$set": {"premium_active": False}},
        )

    return {"received": True}


# ---------- Health ----------
@api.get("/")
async def root():
    return {"service": "Nexora AI", "status": "ok"}


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
