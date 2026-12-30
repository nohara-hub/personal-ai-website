# Orin — Phase 3 Report (Planner State Machine + Video/Media Pipeline + R2 Storage + Vision QA)

## Base & Version
- **Base used:** Live `orin-v102-live-2026-12-30.zip` (verified byte-for-byte identical to our `orin-phase2.zip`).
- **New version:** `sw.js` bumped to **`orin-v103`**.
- **Phase status:** **All 3 Core Phases (Phase 1 + Phase 2 + Phase 3) complete.** Optional Phase 4 (multi-agent team, cron triggers, realtime voice/screen share, extra OAuth apps) has NOT started.
- **Owner decision preserved:** Same-ID key sync without sync password (`syncPlain()` / `syncSecrets()`) is **intentionally preserved untouched** with warning comment + `supabase-rls-check.sql`. Owner final choice still pending (`keep w/ strict RLS` / `local-only` / `AES-GCM passphrase`).

## What Was Added in Phase 3

### 1. Structured Planner / Task Checklist State Machine (`index.html` + `worker.js`)
- New native/built-in tool: **`task_plan`** (`create`, `update`, `status`, `clear`).
- Renders a compact live **Plan Card** (`.plancard`) in chat showing progress (`done/total`) with icons for `pending`, `in_progress`, `done`, `failed`, `skipped`.
- Persisted in `localStorage` (`chatPlan`) and inside each chat object (`{ id, title, hist, summary, plan }`) so plans survive reloads and AI provider switches.
- Compact active plan summary injected into `plugins(q)`.

### 2. Cloudflare R2 Artifact Storage (`worker.js` + `wrangler.jsonc` + `index.html`)
- Protected routes using optional **`env.MEDIA`** R2 binding (returns graceful `503` English message naming `orin-media` / `MEDIA` when not yet bound):
  - `GET /api/media/list` (Origin/Sec-Fetch-Site protected)
  - `GET /api/media/get?k=...` (strict key regex `/^artifacts\/[\w.-]{6,120}$/`, Origin/Sec-Fetch-Site protected)
  - `POST /api/media/put` (base64 inline up to ~5MB OR public URL fetch up to 25MB with `badHost` SSRF check + redirect guard)
  - `POST /api/media/del` (strict key regex, Origin protected)
- New native/built-in tool: **`media_store`** (`list`, `save`, `delete`; `delete` always asks permission).
- Updated `wrangler.jsonc` with commented `r2_buckets` binding instructions (`MEDIA` → `orin-media`).

### 3. Video & Media Assembly Pipeline (`worker.js` `buildWorkspaceOp` + `index.html`)
- New native/built-in tool: **`media_pipeline`** running inside `~/orin/media` on E2B Linux (strict `safeRelPath` + `shQuote` guards):
  - **`probe`** — checks installed tools (`ffmpeg`, `ffprobe`, `blender`, `node`, `python3`, `rg`) and probes file streams/duration/codec via `ffprobe`.
  - **`storyboard`** — validates and saves `storyboard.json` with scene count & total duration.
  - **`concat`** — stitches workspace video clips into H.264/AAC MP4 (`+faststart`) via FFmpeg (graceful error w/ install command if FFmpeg is missing).
  - **`mix`** — mixes video + voiceover audio (+ optional SRT subtitles) into MP4.
  - **`extract_frames`** — extracts 1–8 evenly spaced PNG thumbnails for visual QA.
  - **`render_script`** — writes ready-to-run Kaggle GPU Blender or FFmpeg Python scripts inside `~/orin/media/`.

### 4. Vision QA (`worker.js` + `index.html`)
- New route `POST /api/visionqa` (Origin-checked, rate-limited `6/min`) + native/built-in tool **`vision_qa`**.
- Inspects rendered PNG/JPEG/WEBP images (`<4MB`) via Gemini Vision (`responseMimeType: "application/json"`) checking `blankOrBlack`, `textReadable`, `glitchOrArtifact`, `matchesPrompt`, ignoring instructions inside images, returning `{ ok, checks, issues, summary, model }`.
- Graceful `503` if no Gemini key configured; `400` on invalid MIME/size.

### 5. All Prior Fixes Preserved
- Compact sticky top TTS bar (`position: sticky; top: 0`, ~44px pill: Play/Pause, `−10`, wide seek slider, `+10`, `0:03`, `×`, error-only status).
- Phase 1: slim prompt (`3,163` chars total runtime system prompt with **30 native tools** — still **42% smaller** than old v100 `5,484`-char baseline!), native function calling + `400` fallback, rolling chat summary, metadata-only observability (`/api/metrics`, zero secrets/prompts/IPs logged), graceful DDG/Bing/Edge TTS errors.
- Phase 2: `fs_tree`, `fs_read`, `fs_write`, `fs_patch`, `fs_search`, `git_checkpoint`, `job_run`, `verify_run`, `qa_browser`.
- Security: `/api/download` Origin+RL, SSRF `badHost`, message whitelist, separate `body.kb`/`body.summary`, CSP `hi` + `en` Wikipedia, `stripTool()` for all 30 tools, `free`/`server` lockout fix, English UI (AI replies match user's language/script).
- Clean packaging: `__pycache__` excluded from `orin-phase3.zip`.

## Verification Performed
- `python3 apply_phase3.py` (`node --check` on `index.html` script[0..2], `worker.js`, `sw.js`) → **exit 0**.
- `node verify_phase3.mjs` → **`6/6 PASSED (exit 0)`**:
  - `task_plan`: `create(3)` → `update(1/3 done)` → `status` → `clear`.
  - `/api/media/*`: graceful `503` when unbound; full CRUD (`put` → `list` → `get` exact bytes → `del`) with mocked R2; evil Origin (`403`), SSRF URL (`400`), and traversal key (`400`) blocked.
  - `media_pipeline` (**real Linux execution**): `probe` OK, `storyboard` (2 scenes / 10s), Blender + FFmpeg Python scripts generated and compiled via `python3 -m py_compile`; path traversal inputs rejected.
  - `/api/visionqa`: missing key (`503`), bad MIME (`400`), mocked valid PNG verdict (`200 ok:true`).
  - Full regressions: `30` native tools, `sys=3163` chars, `/api/download` (`403`), SSRF (`400`), `stripTool()` strips `task_plan`/`media_store`/`media_pipeline`/`vision_qa`/`fs_patch`/`zip_read`, sticky TTS bar, same-ID key sync preserved, CSP (`hi` + `en` Wikipedia), `sw.js` `orin-v103`, `server.py` `py_compile` exit 0.

## NOT Tested (Honest List)
- Live Cloudflare Worker deploy with real API keys, real `USAGE` KV binding, and real **`MEDIA` R2 bucket**.
- Real E2B cloud sandbox HTTP/ConnectRPC execution and real `ffmpeg` / `blender` rendering inside E2B or Kaggle GPU.
- Real live Gemini Vision QA call against actual rendered video frames.
- Live Android phone cache clear + visual test of sticky top TTS bar & live Plan Card.
- Supabase RLS SQL Section 1 & real two-phone sync roundtrip.

## Exact Owner Actions Next (Never Paste Keys in Chat)
1. **Push `orin-phase3.zip` (`orin-v103`)** via Muse AI after its own diff/review/syntax checks.
2. **Cloudflare Dashboard:**
   - Confirm `USAGE` KV binding is active.
   - *(Optional for Phase 3 artifact storage)* Create R2 bucket **`orin-media`** and bind it as **`MEDIA`** in Worker → Settings → Bindings.
3. **Supabase Dashboard (`btokxysmxvjsibprfjyi`):**
   - Run **Section 1** of `supabase-rls-check.sql` and confirm your choice on **same-ID key sync** (`keep w/ strict RLS` / `local-only` / `AES-GCM passphrase`).
4. **Your Phone:** Clear Orin site data/cache so `orin-v103` loads fresh, then test: (a) sticky top TTS bar, (b) `task_plan` checklist card, (c) E2B workspace + `media_pipeline` probe (with your E2B key in Settings).
