# Orin v108 — Requesty stale-model fix (2027-01-01)

- Live Requesty /v1/models re-verified: exactly 4 price-0 models — google/gemma-4-31b-it, nvidia/nemotron-3-ultra-550b-a55b, nvidia/nemotron-3.5-lightning-30b-a3b, nvidia/nemotron-3-nano-omni-30b-a3b-reasoning. Error id nvidia/nemotron-3-nano-30b-a3b:free is NOT in catalog and NOT in code (stale saved selection).
- Worker: requested model validated against provider list; invalid/stale id ignored, falls back to provider's listed models (never sent upstream, no 403 insufficient-credits from a paid/unknown id).
- Client: saved manual model validated against P list, cleared if stale. Key status now big green "✓ Key added — saved" + notice. Composer clears immediately on send.
- sw.js orin-v108. Rollback: v107 42a7c9c1. English UI, key sync/security unchanged.
- NOT tested: real Requesty key chat on phone (owner key already in Settings; close/reopen + cache clear).

---

# Orin v107 — Requesty provider (2027-01-01)

- Added Requesty (OpenAI-compatible, https://router.requesty.ai/v1) to worker PROVIDERS + index P selector + Settings key (key_requesty, same-ID sync via existing key_* rule) + Cloudflare secret REQUESTY_API_KEY support (env first, user key fallback, same as NVIDIA/Cohere).
- Free models verified from live /v1/models (price 0, tool calling): google/gemma-4-31b-it (vision), nvidia/nemotron-3-ultra-550b-a55b, nvidia/nemotron-3.5-lightning-30b-a3b, nvidia/nemotron-3-nano-omni-30b-a3b-reasoning. Free limit reported 200/day, no card.
- Auto fallback includes Requesty (worker PROVIDERS order + bada rank + client Auto via P); TOOL_SUPPORT includes requesty; CSP connect-src adds router.requesty.ai; honest no-key error message.
- English UI (lang=en), key sync/security guards unchanged. sw.js orin-v107. Rollback: v106 d9bbbba2.
- NOT tested: real Requesty key chat (owner pastes key in Settings), phone close/reopen.

---

# Orin — v106 Fix-All Report (2026-12-31)

## Base & Version
- **Live base used:** `orin-v105-live-2026-12-30_(1)-3us6e4.zip` (`sw.js`: `orin-v105`).
- **New version:** `sw.js` bumped **`orin-v105` → `orin-v106`**.
- **Rollback point:** `orin-v104` (`47add731`) / `orin-v105` (previous live).
- **UI & language:** Site UI stays **English**; AI replies match the user's language/script.
- **Owner decision preserved:** Same-ID key sync without sync password (`syncPlain()` / `syncSecrets()`) is **intentionally preserved untouched**. Owner final choice still pending (`keep w/ strict RLS` / `local-only` / `AES-GCM passphrase`).

## All 11 Fixes Implemented (`worker.js`, `index.html`, `sw.js`)

1. **Anti-lying / No fake running-job claims (`worker.js` + `index.html`):**
   - Tightened `STRICT NO-LIE RULE` in `SERVER_SYSTEM` & `SYSTEM` (never claim `is running` / `saved` / `created` / `ready`, never invent slugs like `blocky_3d` or sizes like `2 MB` without real non-zero tool evidence).
   - Added runtime guard in `index.html` `send()`: if NO tool ran (`!hidden && !nativeTC && !parseTool(raw)`) and the model claims a notebook/render/MP4/file is running/created/saved (without clear negation), appends a visible warning: `⚠️ Unverified: No tool actually ran in this turn — no Kaggle job, render, or file was started or created.`
2. **Model choice & concise thinking in user's language (`worker.js` + `index.html`):**
   - Expanded `BADA_RE` in both `worker.js` and `index.html` to include `kaggle`, `blender`, `3d`, `gpu`, `render`, `mp4`, `video`, `animation`, `e2b`, `workspace`, `fs_write`, `fs_patch`, `fs_tree`, `verify_run`, plus Hindi terms (`कैगल`, `कागल`, `कागले`, `ब्लेंडर`, `वीडियो`, `रेंडर`, `एनिमेशन`).
   - Demoted small `nvidia/nemotron-3.5-lightning-30b-a3b` behind strong models (`groq/qwen3.8-27b`, `groq/gpt-oss-120b`, `gemini`, `cerebras`, `zai`, `kilo`, `cohere`, `mistral`, `openrouter`) in both `bigFirst` and client `rank`.
   - Capped Gemini 2.5 `thinkingBudget` from `-1` (unlimited) → **`1024`** (quick: `0`), set `thinkingLevel: "low"`, and set `reasoning_effort: "low"` for `qwen/` and `gpt-oss` on standard/short tasks (`"medium"` only for prompts `> 1000` chars).
   - Added `STYLE & THINKING`: keep reasoning brief (2–4 short lines) in the user's own language — no long English rambling.
3. **Smart platform routing (`index.html` `plugins(q)`):**
   - Stopped blind Kaggle pinning on `animation`/`mp4`/`video`.
   - Respects explicit user overrides first (e.g. `"Kaggle nahi, E2B"` / `"E2B only"` pins **E2B Linux**, persisted across retries and tool-result follow-ups; a fresh explicit Kaggle request overrides it).
   - Heavy GPU/3D/Blender prefers Kaggle MCP when connected; when Kaggle is not connected, states so clearly and offers a small CPU E2B alternative if available.
   - When **both** E2B & Kaggle are connected and a media request is ambiguous (`animation`/`video`/`mp4` without `blender`/`gpu`/`html`/`kaggle`/`e2b`), tells AI to briefly ask the user which platform to use.
   - Web/HTML/canvas/SVG tasks route cleanly to E2B CPU without forcing Kaggle.
4. **User format/aspect-ratio & screenshot reading (`worker.js` + `index.html`):**
   - Added `USER SPECS & SCREENSHOTS` rule: follow exact requested target/size/aspect ratio (e.g. YouTube 16:9 vs Shorts 9:16, Google/mobile layout); never switch formats unasked; read visible text/error/state in attached screenshots.
5. **Path normalization + Unicode/Hindi + spaces (`worker.js`):**
   - `safeRelPath()` normalizes `""`, `"."`, `"./"`, `~/orin/workspace`, `$HOME/orin/workspace`, `/home/<user>/orin/workspace`, `/home/<user>/workspace`, `/workspace/`, `workspace/`.
   - Allows spaces and Unicode letters + combining marks (`\p{L}\p{M}\p{N}`) so Hindi filenames like `videos/मेरा वीडियो.html` work safely.
   - Strictly blocks `..`, `.`, leading `-`, `\`, control chars, and escapes outside workspace root (`/etc/passwd`, `~/secret`).
   - Clear error messages include concrete examples (`''`, `'src/app.js'`, `'videos/मेरा वीडियो.html'`).
6. **`fs_write` no silent 60k truncation (`worker.js`):**
   - Added `append: true` support (exposed in `NATIVE_TOOLS`).
   - If `content.length > 60000`, returns an explicit error (`Nothing was truncated or written`) instructing chunked `fs_write` + `append: true`.
   - Always reports exact bytes written/appended and keeps the loud `0`-byte warning.
7. **Cooldown scoping & duration (`worker.js` + `index.html`):**
   - Removed all `1800000` (30-min) lockouts in both `worker.js` and `index.html`.
   - `401/402/403` cooldown reduced **`30m` → `3m` (`180000` ms)**, `429` stays **`2m` (`120000` ms)**.
   - Scoped to **model-only (`coolM` / `ck(id, model)`)** so a single model error never locks out an entire provider globally across all users/models (`401` skips remaining models of that provider in the same request only).
8. **Removed stale `"user asked to start/run"` conflict (`worker.js` + `index.html`):**
   - Both `SERVER_SYSTEM` and `SYSTEM` now align cleanly with `MODE=AUTO` (permission card still gates mutating edits/commands).
9. **Double-voice / single-engine TTS fix (`index.html`):**
   - Added `ttsResetAudioPlayer(c)` that pauses `<audio>`, clears `onloadedmetadata`, removes `src` + calls `load()`, revokes chunk object URLs, and resets player state.
   - Switching to `mobile` fallback mid-stream (e.g. chunk 0 played on Gemini, chunk 1 failed) now **clears/stops `<audio>` AND cancels `speechSynthesis` BEFORE speaking** — strictly one engine at a time.
   - `playBtn.onclick` controls only the active engine; `ttsPlayChunk`/`ttsAddChunk` abort immediately if `ctl.mobile` is true; mixed/partial mobile audio is never cached.
10. **Honest missing-platform messages (`index.html`):**
    - Missing Kaggle MCP explicitly stated with optional small CPU E2B alternative (when E2B is connected).
    - Missing E2B key explicitly stated (`General > Manage API keys > E2B Linux`) — no fake execution.
11. **Strict coding workflow (`worker.js` + `index.html`):**
    - `task_plan` → `fs_tree` → `git_checkpoint` → surgical `fs_patch` (or chunked `fs_write`) → `verify_run` → fix & re-test (max 3 tries) → reply with real stdout/bytes evidence; stop and report blocker if stuck.
    - `SERVER_SYSTEM` length: **`3,802` chars** (still **31% smaller** than old v100 `5,484`-char baseline).

## Files Changed
- `worker.js`
- `index.html`
- `sw.js` (`orin-v105` → `orin-v106`)
- `REPORT.md`

## TESTED (Fake Site/Mock API + Real Linux Shell — `6/6 PASSED`, exit 0)
1. **Syntax & version:** `index.html` (1 `importmap` JSON + 3 JS scripts), `worker.js`, `sw.js` (`orin-v106`), `server.py` (`py_compile`) → OK.
2. **Scenario 1 (Blender both connected + anti-lying guard):** `plugins()` prefers Kaggle MCP; runtime guard flags `"Kaggle notebook blocky_3d chal raha hai, Blender MP4 ban raha hai (2 MB)"` and spares honest negation `"Kaggle notebook nahi chal raha, tool run fail hua."`.
3. **Scenario 2 & 3 (`"Kaggle nahi, E2B"`, ambiguous, missing Kaggle/E2B, Hindi+space paths):**
   - `"HTML animation banao, Kaggle nahi E2B use karo"` pins E2B across initial turn, `"Try again"` retry, and hidden tool-result follow-up.
   - `"E2B only"` with missing E2B key reports not configured.
   - Ambiguous `"Make an animation video"` (both connected) prompts AI to ask user.
   - `"Kaggle GPU se Blender render karo"` (no Kaggle) reports not connected + offers E2B CPU option.
   - `safeRelPath` accepts all 11 valid prefixes incl. `/home/alice/orin/workspace/app.js`, `/home/bob/workspace/sub/a.js`, `/workspace/file 1.html`, `videos/मेरा वीडियो.html`; blocks all 7 malicious/escape paths; real Linux `fs_write` + `fs_read` + `fs_tree` verified Hindi + space file contents.
4. **Scenario 4 & 6 (Short Python big model, low thinking, Gemini 1024 cap, 429 retry, 403 model-only 3m cooldown, 60k chunked `fs_write`):**
   - Short Python picks `groq` `qwen/qwen3.8-27b` first with `reasoning_effort: "low"`.
   - Gemini `2.5-flash` caps `thinkingBudget` to `1024` (never `-1`).
   - Mocked `429` with tools retries once without tools → `200 OK`.
   - Mocked `403` on `qwen/qwen3.8-27b` cools only that model and falls back to `openai/gpt-oss-120b` on the **same provider (`groq`)** → `200 OK`.
   - `fs_write` rejects 65,000 chars explicitly (zero silent truncation); real Linux `40k` + `append: true` `25k` writes exact `65000 bytes`; `0`-byte write prints `WARNING: WROTE 0 bytes`.
   - Regressions: `/api/download` evil Origin `403`, `/api/media/list` unbound `503`, `/api/visionqa` missing key `503`.
5. **Scenario 5 (Double-voice TTS fix):** Simulated chunk 0 playing on HTML5 Audio + chunk 1 failing → verified `player.pause()`, `player.clearSrc`, `url.revoke`, and `speechSynthesis.cancel()` all ran before `speechSynthesis.speak()`, and `audioPut` was NOT called for mixed/partial audio.
6. **Prompt/config invariants:** Zero `"user asked to start/run"` left, zero `1800000` (30m) cooldowns left, small NVIDIA demoted behind strong models, CSP (`hi` + `en` Wikipedia) & same-ID key sync preserved untouched.

## NOT TESTED (Honest List — Phone Is Final Judge)
- Real Android phone browser/PWA test after clearing cache (`orin-v106`): real audio/TTS double-voice check, sticky player, live permission cards, unverified warning badge UI, and real voice mic (`Kaggle` vs `कल`).
- Live Cloudflare Worker deployment with real API keys, real `USAGE` KV binding, real `MEDIA` R2 bucket (`orin-media`, still optional).
- Real E2B cloud sandbox HTTP/ConnectRPC execution and real Kaggle MCP GPU Blender render.
- Supabase RLS SQL Section 1 (`supabase-rls-check.sql`) & real two-phone sync roundtrip.

## Exact Owner Actions Remaining (Never Paste Keys in Chat)
1. Have Muse AI diff `orin-v106.zip` against live `v105`, check syntax, confirm same-ID key sync & security guards are intact, and push as `orin-v106`.
2. On your phone: clear Orin site cache/data so `orin-v106` loads fresh, then test: (a) Blender/Kaggle prompt, (b) `"Kaggle nahi E2B"` HTML animation, (c) short Python task, (d) speaker TTS playback, (e) file attachment.
3. Cloudflare (optional): create R2 bucket `orin-media` and bind as `MEDIA` for Phase 3 artifact storage.
4. Supabase (`btokxysmxvjsibprfjyi`): run Section 1 of `supabase-rls-check.sql` and confirm your choice on same-ID key sync (`keep w/ strict RLS` / `local-only` / `AES-GCM passphrase`).
