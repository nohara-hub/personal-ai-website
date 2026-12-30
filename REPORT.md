# Orin — Phase 1 Report (Strong Foundation)

## Phase Status
- **Current work:** **Phase 1 ONLY** (Strong Foundation). **Phase 2 has NOT started.**
- **Base used:** Built on the previously attached `personal-ai-website-main_(1)_(6)-aqoa90.zip` + our `orin-english-fixed.zip` fixes (`sw.js` bumped to `orin-v101`).
  - **Note for Muse AI:** No `Orin v100` ZIP was attached in this turn. Please diff carefully against live `v100` before pushing so no `v100`-only changes are overwritten.

## Owner Decision Conflict — Same-ID Key Sync (PRESERVED, NOT REMOVED)
- Per the owner's instruction, **same-ID key sync without a sync password is preserved** in `index.html` (`syncPlain()` / `syncSecrets()` / `syncPush()` / `syncApply()`), with an explicit warning comment and updated Settings/Privacy wording.
- **Security risk:** `key_*`, `ghtoken`, and MCP connector tokens are stored in **plaintext** inside Supabase `public.chats` (`title = '__orin_settings__'`). Protection relies strictly on Supabase Auth, strict owner-only RLS, and keeping the user's account secure. Any DB leak, misconfigured RLS, or XSS exposes all synced tokens.
- **Options for owner (no silent change made):**
  1. Keep same-ID sync as-is (verify strict RLS with `supabase-rls-check.sql`).
  2. Switch secrets to local-only on each device (no cloud sync of keys).
  3. Add Web Crypto AES-GCM passphrase encryption before syncing secrets.

## Files Changed
- `worker.js`
  - **Prompt deduplication:** Shrunk `SERVER_SYSTEM` + runtime system prompt from `5,484` → `2,344` chars (**57% smaller**) while preserving language/script matching, accuracy, prompt-injection defense, privacy, E2B test rules, MCP format, and ZIP rules.
  - **Native function calling (`tools` API):** Added `NATIVE_TOOLS` definitions for core Orin tools, `toGeminiTools()` (`functionDeclarations`) for Gemini, and `toOpenAITools()` (`tools` + `tool_choice: "auto"`) for OpenAI-compatible providers (`groq`, `cerebras`, `mistral`, `openrouter`, `zai`, `cohere`, `nvidia`). Streams accumulate OpenAI/Groq `delta.tool_calls` chunks and emit `{ tc: { name, args } }` (plus immediate `{ tc }` for Gemini `functionCall`). Automatically retries **without `tools`** on `400`/`422` (falling back seamlessly to ```` ```tool ```` text blocks).
  - **Rolling summary support:** Added separate bounded `body.summary` (up to 2,000 chars) alongside separate `body.kb` (up to 12,000 chars) and `body.context` (up to 12,000 chars).
  - **Observability metrics (no prompts/keys/IPs logged):** Added `METRICS` aggregate counters, one structured JSON log per chat (`{ ev, mode, ok, provider, model, status, fallbacks, latencyMs, nativeTools, toolCalls }`), SSE `{ meta: ... }`, and protected read-only `GET /api/metrics` (Origin/Sec-Fetch-Site checked).
  - **Graceful free-tier errors:** Clear English errors for DuckDuckGo/Bing HTTP/CAPTCHA/timeout failures (with optional Tavily hint) and Edge TTS WebSocket failures (with Gemini/device voice hint).
  - **All previous security fixes kept:** `/api/download` Origin/Sec-Fetch-Site (`403`) + rate limit (`20/min → 429`), SSRF `badHost()` (incl. CGNAT `100.64.0.0/10`, `198.18.0.0/15`, reserved ranges, trailing dots), explicit message field whitelist, separate `body.kb`.
- `index.html`
  - **Prompt deduplication:** Shrunk `SYSTEM` (`5,677` → `2,320` chars, **59% smaller**) and `plugins(q)` body (`7,826` → `1,738` chars, **78% smaller**) so rules live once and `plugins(q)` only emits dynamic active state.
  - **Native tool-call client handling:** Updated `chunk()`, `send()`, and `runTool()` to consume `{ tc }` / Gemini `functionCall` / OpenAI `delta.tool_calls` while keeping ```` ```tool ```` parsing as fallback.
  - **Rolling chat summarization:** Added `buildRollingSummary()` + `trimWithSummary()` + `chatSum` (persisted in `localStorage` and per-chat objects `{ id, title, hist, summary }`). Turns older than `SEND_TAIL` (20) / `MAX_HIST` (40) are rolled into a deduplicated 1,800-char summary and sent via `body.summary` instead of silently disappearing.
  - **Client diagnostics:** Added metadata-only `orinMetrics` counters shown under **Settings → Usage & limits** (NO prompts, responses, or API keys stored).
  - **Kept fixes & owner choice:** Kept `en.wikipedia.org` CSP, `zip_*` + `python` stripping in `TOOLNAMES`/`stripTool`, `free`/`server` 30-min lockout fix + retry `cool` clear, English UI (multilingual AI replies preserved). Restored owner's same-ID key sync with explicit risk comment & updated Settings/Privacy wording.
- `sw.js` — Bumped cache version to `orin-v101`.
- `wrangler.jsonc` — Clean English `USAGE` KV binding & optional rate-limit binding instructions (placeholders only).
- `supabase-rls-check.sql` — **New file:** schema/RLS inspection queries + strict owner-only policy template for `public.chats`.
- `REPORT.md` — Updated honestly.

## Commands Run & Verified Results
1. `python3 apply_phase1.py` (includes `node --check` on all 3 inline `<script>` blocks in `index.html` + `node --input-type=module --check` on `worker.js` and `sw.js`) → **exit 0**:
   - `SYSTEM prompt`: `5677 -> 2320 chars (59% smaller)`
   - `plugins(q) body`: `7826 -> 1738 chars (78% smaller)`
   - Syntax OK: `index.html script[0..2]`, `worker.js`, `sw.js`
2. `node verify_phase1.mjs` → **14/14 checks PASSED (exit 0)**:
   - Prompt size reduction (`worker.js` runtime system prompt: `2344` chars vs `5484` baseline = **57% smaller**)
   - Gemini native tool calling (`functionDeclarations` sent → `{ tc }` emitted)
   - Groq/OpenAI-compatible native tool calling (split `delta.tool_calls` chunks assembled → single `{ tc }`)
   - Native tool `400` fallback (`attempts=[true,false]`, retried cleanly without `tools`)
   - Multi-provider `429`/`500` fallback (`gemini:429 -> groq:500 -> groq:500 -> groq:500 -> zai:200`)
   - Observability metrics & `GET /api/metrics` (evil Origin `403`, counters accurate, **ZERO** prompts/keys/IPs leaked in logs or response)
   - Rolling chat summary (turn #1 fact preserved inside 605-char summary & forwarded by `worker.js`)
   - Graceful DuckDuckGo CAPTCHA + Bing bot-check failure (`HTTP 502`, clear English + Tavily hint)
   - Graceful Edge TTS WebSocket failure (`HTTP 502`, clear English + Gemini/device voice hint)
   - Security regression: `/api/download` (`evil=403`, `same-origin=20 ok / 2 429`)
   - Security regression: SSRF `badHost` (`0` upstream fetches for `127.0.0.1`, `127.1`, `100.64.0.1`, `198.18.0.1`, `127.0.0.1.`), message whitelist (`["role","content"]`), separate `body.kb` preserved
   - CSP `connect-src` audit: all **19** external `fetch()` hosts allowed
   - Frontend regressions: `stripTool()` strips fenced & bare `zip_read`/`zip_list`/`zip_download`, `free`/`server` lockout fix & retry `cool` clear intact, same-ID key sync preserved w/ warning, `supabase-rls-check.sql` present
   - `python3 -m py_compile server.py` → exit 0

## NOT Tested (Honest List)
- Live Cloudflare Worker deployment with real provider API keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, etc.) and real native tool-call responses from live models.
- Real `USAGE` KV binding & persistence across Worker isolates.
- Real Supabase auth/login, same-ID sync roundtrip, and RLS enforcement on `public.chats`.
- Live GitHub OAuth flow, real E2B Linux execution, real Kaggle GPU MCP jobs, real Slack/Notion webhooks.
- Live browser rendering of `orin-phase1.zip`, real microphone recording/45s chunking, Edge TTS live WebSocket, offline Piper TTS, and mobile PWA install/offline mode.
- Remaining minor Hinglish notices inside deeper helper functions (`runStep`, `attach`, `zip`, `mic`/`stt`, Kaggle cards) and `server.py` (can be cleaned in a quick follow-up or with Phase 2).

## Exact Owner Actions Before Starting Phase 2
1. **Cloudflare Dashboard:**
   - Create KV namespace `orin-usage` and bind it to your Worker as `USAGE` (or uncomment the binding in `wrangler.jsonc` with your namespace ID).
   - Ensure real API keys are set ONLY in **Worker → Settings → Variables and Secrets** (never in code or chat).
   - After deploying, check Worker Logs to confirm structured `{ ev: "chat", ... }` JSON appears with zero prompts/keys.
2. **Supabase Dashboard (`btokxysmxvjsibprfjyi`):**
   - Run **Section 1** of `supabase-rls-check.sql` in the SQL Editor to inspect `public.chats` columns and current RLS policies.
   - Verify/enable strict owner-only RLS policies (**Section 2** template, adjusted to your exact owner column name).
   - Confirm whether the publishable/anon key in `index.html` matches project `btokxysmxvjsibprfjyi` (Dashboard → Settings → API Keys).
   - Decide explicitly on **same-ID key sync**: keep as-is (with verified strict RLS), switch to local-only, or upgrade to AES-GCM passphrase encryption.
3. **Your Device (Live Smoke Test):**
   - Open the deployed site, test 1 short chat, 1 coding chat (check `Usage & limits` diagnostics), 1 tool call (weather/wiki/search), retry after error, and sign-in/cloud sync if enabled.
   - Report any errors back before starting **Phase 2** (Persistent Workspace, diff edits, Git checkpoints, Async Command Runner, Browser QA).
