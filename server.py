#!/usr/bin/env python3
"""Personal AI chat backend.

- Zero dependencies (Python standard library only) -> runs anywhere, light on CPU.
- API keys live ONLY in .env on the server. Never in frontend code.
- Multiple free providers with rotation/fallback, all OpenAI-compatible:
  Google Gemini, Groq, OpenRouter, Cerebras, Mistral.
- No extra content filtering in this code: model responses pass through as-is.
  (Each provider's own model may still refuse some things; that is inside the
  model and cannot be removed from here.)
"""
import json
import os
import urllib.request
import urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path(__file__).resolve().parent


def load_env():
    """Load KEY=value lines from .env next to this file (does not override real env)."""
    env_file = BASE / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_env()

# Provider order = try order. First one with a key that answers wins.
# All use the OpenAI-compatible /chat/completions shape.
PROVIDERS = [
    {
        "name": "gemini",
        "label": "Google Gemini",
        "key_env": "GEMINI_API_KEY",
        "base_url": "https://generativelanguage.googleapis.com/v1beta/openai",
        "model_env": "GEMINI_MODEL",
        "default_model": "gemini-2.5-flash",
    },
    {
        "name": "groq",
        "label": "Groq",
        "key_env": "GROQ_API_KEY",
        "base_url": "https://api.groq.com/openai/v1",
        "model_env": "GROQ_MODEL",
        "default_model": "llama-3.3-70b-versatile",
    },
    {
        "name": "openrouter",
        "label": "OpenRouter",
        "key_env": "OPENROUTER_API_KEY",
        "base_url": "https://openrouter.ai/api/v1",
        "model_env": "OPENROUTER_MODEL",
        "default_model": "meta-llama/llama-3.3-70b-instruct:free",
    },
    {
        "name": "cerebras",
        "label": "Cerebras",
        "key_env": "CEREBRAS_API_KEY",
        "base_url": "https://api.cerebras.ai/v1",
        "model_env": "CEREBRAS_MODEL",
        "default_model": "llama-3.3-70b",
    },
    {
        "name": "mistral",
        "label": "Mistral",
        "key_env": "MISTRAL_API_KEY",
        "base_url": "https://api.mistral.ai/v1",
        "model_env": "MISTRAL_MODEL",
        "default_model": "mistral-small-latest",
    },
]

SYSTEM_PROMPT = os.environ.get(
    "SYSTEM_PROMPT",
    "You are a helpful personal AI assistant. Reply in the same language the "
    "user writes in (Hindi, Hinglish, Bengali or English). Be direct and "
    "clear. Answer every question as helpfully as you can.",
)


def configured_providers():
    out = []
    for p in PROVIDERS:
        key = os.environ.get(p["key_env"], "").strip()
        if key:
            out.append({**p, "key": key,
                        "model": os.environ.get(p["model_env"], "").strip() or p["default_model"]})
    return out


def call_provider(provider, messages):
    """One chat completion call. Returns reply text, raises on failure."""
    payload = json.dumps({
        "model": provider["model"],
        "messages": [{"role": "system", "content": SYSTEM_PROMPT}] + messages,
    }).encode("utf-8")
    req = urllib.request.Request(
        provider["base_url"].rstrip("/") + "/chat/completions",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": "Bearer " + provider["key"],
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data["choices"][0]["message"]["content"]


def chat(messages):
    """Try each configured provider in order; fall back on any error/rate-limit."""
    providers = configured_providers()
    if not providers:
        return None, None, (
            "Abhi koi API key nahi lagi hai. Server par .env file mein kam se kam "
            "ek free API key daalni hogi (README dekho). / No API key configured yet."
        )
    errors = []
    for provider in providers:
        try:
            reply = call_provider(provider, messages)
            return reply, provider["label"], None
        except urllib.error.HTTPError as e:
            errors.append(f"{provider['label']}: HTTP {e.code}")
        except Exception as e:  # network, timeout, bad JSON, etc.
            errors.append(f"{provider['label']}: {type(e).__name__}")
    return None, None, "Sab provider fail ho gaye (" + "; ".join(errors) + "). Thodi der baad phir try karo."


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):  # keep logs quiet-ish
        print("%s - %s" % (self.address_string(), fmt % args))

    def send_json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path in ("/", "/index.html"):
            page = BASE / "index.html"
            if page.exists():
                body = page.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            else:
                self.send_json({"error": "index.html missing"}, 500)
        elif self.path == "/health":
            self.send_json({
                "ok": True,
                "providers_configured": [p["label"] for p in configured_providers()],
            })
        else:
            self.send_json({"error": "not found"}, 404)

    def do_POST(self):
        if self.path != "/api/chat":
            self.send_json({"error": "not found"}, 404)
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        except Exception:
            self.send_json({"error": "Galat request bheji gayi."}, 400)
            return
        messages = data.get("messages") or []
        # Keep only role/content, last 20 turns, sane sizes.
        clean = []
        for m in messages[-20:]:
            if isinstance(m, dict) and m.get("role") in ("user", "assistant") and m.get("content"):
                clean.append({"role": m["role"], "content": str(m["content"])[:8000]})
        if not clean:
            self.send_json({"error": "Pehle kuch likho, phir bhejo."}, 400)
            return
        reply, provider, error = chat(clean)
        if error:
            self.send_json({"error": error}, 503)
        else:
            self.send_json({"reply": reply, "provider": provider})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8080"))
    print(f"Personal AI website chal raha hai: http://0.0.0.0:{port}")
    print("Configured providers:", [p["label"] for p in configured_providers()] or "KOI NAHI (.env mein key daalo)")
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()
