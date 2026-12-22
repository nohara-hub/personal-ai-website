# Orin

A free AI assistant: chat, voice, plugins (GitHub, MCP servers and more) and code review.

## Files
- `index.html` — the whole app (installable PWA). `worker.js` — Cloudflare Worker backend. `sw.js`, `manifest.json` and the `icon-*.png` files — install and offline support.
- `guide.html`, `privacy.html` — help and privacy pages. `server.py` — optional older self-hosted backend.

## Setup
1. Push the files to your repo and deploy on Cloudflare Workers (`wrangler.jsonc`).
2. Add API keys only as Worker secrets (Dashboard → Worker → Settings → Variables and Secrets): `GEMINI_API_KEY`, `GROQ_API_KEY`, and others you use. Never commit keys.
3. Optional limits: bind a KV namespace named `USAGE`; set `DAILY_LIMIT` (default 1000) and `USER_DAILY_LIMIT` (default 200).
4. Optional GitHub login: set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.
