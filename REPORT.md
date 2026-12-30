# Orin — v105 Report (v104 Fixes + Red-Error Recovery + Kaggle GPU Pinning + Voice-STT & 0-Byte Anti-Hallucination Guards)

## Base & Version
- **Base used:** Live `orin-v103-live-2026-12-30.zip` (commit `9f281e67`, verified byte-for-byte identical to `orin-phase3.zip`).
- **New version:** `sw.js` bumped to **`orin-v105`** (supersedes unpushed `orin-v104-wsfix.zip` — includes ALL `v104` fixes plus red-error, Kaggle routing, voice-STT, and 0-byte/anti-hallucination fixes).
- **Rollback point:** `orin-v103` (`9f281e67`).
- **Owner decision preserved:** Same-ID key sync without sync password (`syncPlain()` / `syncSecrets()`) is **intentionally preserved untouched** with warning comment + `supabase-rls-check.sql`. Owner final choice still pending (`keep w/ strict RLS` / `local-only` / `AES-GCM passphrase`).

## What Was Fixed in `orin-v105`

### A. All `v104` Fixes Included
1. **`~/orin/workspace` path bug (`worker.js` + `index.html`):** `safeRelPath()` normalizes harmless workspace-root prefixes (`""`, `"."`, `"./"`, `"~/orin/workspace"`, `"$HOME/orin/workspace"`, `"/home/<user>/orin/workspace"`) while strictly blocking `..`, `\`, `\0`, and escapes. `NATIVE_TOOLS` and context hints instruct relative paths (`''` for root).
2. **Removed forced `"start karo"` gate (`index.html` + `worker.js`):** Replaced `wantsStart(q)` with default-ON `linuxOK = !blocksRun(q)` so normal tasks, retries, and international users auto-run appropriate tools. Explicit opt-outs still stop execution (`don't run/execute/start/retry/edit/write/modify`, `just/only plan/explain`, `mat chalao`, `retry na/mat karo`, `ruk jao`, etc.). `askPerm()` permission card still gates mutating actions.
3. **Multi-step native tool chaining (`worker.js` + `index.html`):** Re-enabled `nativeTools` on tool-result follow-ups (`worker.js`: `srvMode !== "small"`, `index.html`: `depth < 6`).

### B. Red-Error Fixes (File Attachments + Repeated Retries)
4. **Non-quick request timeout raised `12s` → `25s` (`worker.js`):** Keeps `6s` for quick greetings while preventing premature abort/cooldown on large photos/videos/ZIPs.
5. **Automatic tool-less fallback on `429` and `413` (`worker.js`):** When oversized `zipText` + 30 tool schemas trigger a TPM `429` or `413`, Worker now retries **once without tool schemas** before cooling/skipping the provider.
6. **Shorter `429` cooldown (`10m` → `2m`) (`worker.js` + `index.html`):** Prevents a single TPM spike from locking out Gemini/Groq for 10 minutes. Non-404 model cooldowns reduced `5m` → `3m`.
7. **`/api/chat` rate limit raised `10/min` → `25/min` (`worker.js`):** Prevents multi-step tool loops + retries from hitting self-inflicted red `429` errors.
8. **Vision-first fallback (`worker.js`):** `bigFirst` when `hasFile` tries `kilo` (`nvidia/nemotron-3.5-super-vl:free`) ahead of non-vision Groq text models.

### C. Kaggle Routing, Voice-STT, 0-Byte & Anti-Hallucination Fixes (From Live Self-Report)
9. **Voice-STT prompt (`worker.js` + `index.html`):** Preserves technical English terms (`Kaggle`, `Blender`, `GPU`, `MP4`, `E2B`, `GitHub`, `Python`, `HTML`, `API`, `ZIP`) and explicitly warns not to transcribe `"Kaggle"` as `"kal"` / `"कल"` in 3D/video/GPU/render/notebook context.
10. **Kaggle GPU platform pinning across tool loops (`index.html` `plugins(q)`):** Now inspects the **last 3 real user messages** (ignoring hidden tool-result text) and detects Kaggle/GPU/3D/Blender/video/render plus Hindi voice-STT variants (`कागल`, `कैगल`, `कागले`, `केगल`, or `कल`/`kal` with 3D/video/render). Emits an explicit **`PLATFORM PIN`** to use Kaggle MCP (and NOT switch to E2B `fs_write`) when connected, or warns clearly that Kaggle MCP is NOT connected (no fake E2B rendering!).
11. **0-byte file guard (`worker.js` `fs_write` + `index.html` `runEnd()`):** `fs_write` emits a loud `WARNING: WROTE 0 bytes (EMPTY FILE) ... do NOT tell the user this file is finished!`, and Run Card marks it `"bad"` (red status).
12. **Anti-hallucination evidence rule (`worker.js` `SERVER_SYSTEM` + `index.html` `SYSTEM` + tool follow-up prompt):** Never claim a video/MP4/image/file was created or invent sizes (e.g. `'2 MB'`) unless a tool result returned the real file/URL and non-zero bytes; never switch a Kaggle GPU request back to E2B. `SERVER_SYSTEM` remains slim at **`3,382` chars** (**38% smaller** than old v100 `5,484`-char baseline).

### Files Changed
- `worker.js`
- `index.html`
- `sw.js` (`orin-v103` → `orin-v105`)
- `REPORT.md`

## Verification Performed (`verify_v105.mjs` — `8/8 PASSED`, exit 0)
1. **Syntax checks:** `index.html` (1 `importmap` JSON + 3 JS `<script>` blocks), `worker.js`, `sw.js`, `server.py` (`py_compile`) → OK.
2. **`sw.js` version:** Confirmed `orin-v105`.
3. **Bug A + 0-byte guard:** 10 valid workspace prefixes PASS, 9 malicious escapes BLOCKED; real Linux `fs_write` empty file warns `WARNING: WROTE 0 bytes` & `runEnd()` sets `st="bad"`; non-empty `fs_write` + `fs_tree` PASS.
4. **Bug B (`blocksRun`):** Auto-start default ON across English/Hindi/Spanish/Japanese/retries (incl. `"don't change the header color, just fix the button"`), all 9 tested opt-outs blocked, zero `"start karo"` / `"shuru karunga"` / `"jab tum"` left.
5. **Bug C + Red-error fixes (real `worker.fetch`):** `25s` timeout, `25/min` `/api/chat` limit, `2m` `429` cooldown, VL-first `hasFile` order, `mode: "tool"` keeps 30 native tools, `mode: "small"` sends no tools, mocked Groq **`429`** and **`413`** with tools both **automatically retry once without tools and return `200 OK`**.
6. **Security regressions:** `/api/download` evil Origin `403`, `/api/media/list` unbound `503` + evil Origin `403`, `/api/visionqa` missing key `503`, SSRF `100.64.0.1` / `127.0.0.1` / `198.18.0.1` → `400`.
7. **Kaggle pin + Voice-STT + slim prompt:** `PLATFORM PIN` fired for English Kaggle, Hindi voice-STT `"कल की मदद से 3D वीडियो रेंडर करो"`, hidden tool-result follow-up turn, and unconnected-Kaggle warning; both STT prompts updated; `SERVER_SYSTEM` = **`3,382` chars**.
8. **Static regressions:** CSP (`hi` + `en` Wikipedia), same-ID key sync preserved untouched, sticky top TTS bar, `depth < 6` chaining.

## NOT Tested (Honest List)
- Live Cloudflare Worker deployment with real provider keys, real E2B cloud sandbox, and real Kaggle MCP GPU notebook execution / Blender render.
- Live phone microphone STT with spoken `"Kaggle"` vs `"कल"`.
- Live Android phone cache clear + UI verification of permission card, Run Card 0-byte badge, and multi-step tool chaining.
- Cloudflare R2 `MEDIA` bucket (`orin-media`) binding (optional; still graceful `503`).
- Supabase RLS Section 1 (`supabase-rls-check.sql`) & real two-phone sync roundtrip.

## Owner Actions Remaining (Never Paste Keys in Chat)
1. Have Muse AI diff, review, syntax-check, and push **`orin-v105.zip`** as `orin-v105` (no need to push `orin-v104-wsfix.zip` separately — `orin-v105.zip` includes everything).
2. On your phone: clear Orin site cache/data so `orin-v105` loads fresh, then test attaching a file and running a Kaggle/3D prompt. *(If a red box still appears, send the exact 1-line text inside it.)*
3. Cloudflare (`USAGE` KV + `AI` already active): optionally create R2 bucket `orin-media` and bind it as `MEDIA` for Phase 3 artifact storage.
4. Supabase (`btokxysmxvjsibprfjyi`): run Section 1 of `supabase-rls-check.sql` and confirm your choice on same-ID key sync (`keep w/ strict RLS` / `local-only` / `AES-GCM passphrase`).
