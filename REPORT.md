# Orin — v104 Hotfix Report (Workspace Path Fix + Auto-Start Tool Mode + Multi-Step Native Chaining)

## Base & Version
- **Base used:** Live `orin-v103-live-2026-12-30.zip` (commit `9f281e67`, verified byte-for-byte identical to `orin-phase3.zip`).
- **New version:** `sw.js` bumped from `orin-v103` → **`orin-v104`**.
- **Rollback point:** `orin-v103` (`9f281e67`).
- **Owner decision preserved:** Same-ID key sync without sync password (`syncPlain()` / `syncSecrets()`) is **intentionally preserved untouched** with warning comment + `supabase-rls-check.sql`. Owner final choice still pending (`keep w/ strict RLS` / `local-only` / `AES-GCM passphrase`).

## Root Causes Found & Fixed in `orin-v104`

### 1. Bug A — `~/orin/workspace` Rejected as "Invalid workspace path" (`worker.js` + `index.html`)
- **Cause:** `NATIVE_TOOLS` (`fs_tree`) explicitly mentioned `(~/orin/workspace)` while `safeRelPath()` rejected any path starting with `~`, `/`, or `.`. The LLM naturally passed `~/orin/workspace`, hit `Invalid workspace path.`, and hallucinated about missing Kaggle mounts.
- **Fix:**
  - Updated `safeRelPath()` in `worker.js` to normalize harmless LLM workspace-root prefixes (`""`, `"."`, `"./"`, `"~/orin/workspace"`, `"$HOME/orin/workspace"`, `"/home/<user>/orin/workspace"`) while still **strictly blocking** `..`, `\`, `\0`, and any path outside the workspace root.
  - Updated `NATIVE_TOOLS` (`fs_tree`, `fs_read`, `fs_write`, `fs_patch`, `fs_search`) descriptions and `index.html` E2B runtime context hint to clearly instruct relative paths (`''` for root).
  - Improved `fs_tree` / `fs_read` error messages with clear relative-path examples.

### 2. Bug B — Forced `"start karo"` Double-Gate Blocking Retries & International Users (`index.html` + `worker.js`)
- **Cause:** `index.html` reset `linuxOK = wantsStart(q) || !!pendingFile?.zipText` on **every** new message. Because `wantsStart()` only matched narrow Hindi/English magic phrases, retries, follow-ups, and requests from non-Hindi users got blocked with `When you say "start karo", only then will I start.` This was also redundant because `askPerm(what, key)` **already** shows a permission card (`Allow once` / `Always allow` / `Deny`) before any mutating command, write, delete, or rollback.
- **Fix:**
  - Replaced `wantsStart(q)` with default-ON **`linuxOK = !blocksRun(q)`** in `index.html`.
  - Tools now run automatically based on the user's task in **any language** (English, Hindi, Hinglish, Spanish, Japanese, retries, follow-ups).
  - Execution is only skipped when the user explicitly opts out on that turn (`don't run/execute/start/retry/edit/write/modify`, `just/only plan/explain/review`, `plan only`, `without running`, `mat chalao`, `start mat`, `shuru mat`, `retry na/mat karo`, `ruk jao`, `rok do`, `मत चलाओ`, `शुरू मत`, `रुक जाओ`, `रोक दो`). Avoided false positives on phrases like `"don't change the header color, just fix the button"`.
  - Removed all `"start karo"` Hinglish instructions from both `index.html` (`memBubble` + direct `sys` prompt) and `worker.js` (`serverSystem()` `MODE=AUTO` / `MODE=NO_EXEC` / `MODE=TOOL_RESULT`).
  - **Safety unchanged:** `askPerm()` still gates mutating commands, writes, deletes, and rollbacks.

### 3. Bug C — Native Function Calling Turned Off on Tool-Result Follow-Ups (`worker.js` + `index.html`)
- **Cause:** Both `worker.js` (`srvMode !== "tool"`) and `index.html` (`nativeTools:!light&&!hidden`) disabled native tool schemas after Step 1, breaking multi-step chaining (e.g., `task_plan` → `fs_tree` → `fs_read` → `fs_patch` → `verify_run`).
- **Fix:**
  - `worker.js`: `const useNativeBase = wantNativeTools && srvMode !== "small";` (native tools stay available on `MODE=TOOL_RESULT` follow-ups; still off on `MODE=SMALL`).
  - `index.html`: `nativeTools:!light&&depth<6` (matches the existing tool-loop depth cap of 6).

### Files Changed
- `worker.js`
- `index.html`
- `sw.js` (`orin-v103` → `orin-v104`)
- `REPORT.md`

## Verification Performed (`verify_v104.mjs` — `7/7 PASSED`, exit 0)
1. **Syntax checks:** `index.html` (1 `importmap` JSON + 3 JS `<script>` blocks), `worker.js`, `sw.js`, and `server.py` (`python3 -m py_compile`) → all OK.
2. **`sw.js` version:** Confirmed `orin-v104` (no leftover `orin-v103`).
3. **Bug A (`safeRelPath` / `buildWorkspaceOp`):** All 10 workspace-prefix variants (`""`, `"."`, `"./"`, `"~/orin/workspace"`, `"~/orin/workspace/"`, `"$HOME/orin/workspace"`, `"/home/user/orin/workspace"`, `"/home/e2b/orin/workspace/"`, `"./app.js"`, `"~/orin/workspace/src/app.js"`) PASSED; all 9 malicious/escape paths (`../etc/passwd`, `/etc/passwd`, `~/secret`, `~/orin/other/x`, `~/orin/workspace/../etc/passwd`, `/home/user/orin/workspace/../../etc/passwd`, `$HOME/other`, `a\b`, `a\0b`) BLOCKED; real Linux `bash` `fs_write` + `fs_tree` with `~/orin/workspace` created and listed `hello.txt`.
4. **Bug B (`blocksRun` / auto-start):** All 10 normal/international/retry prompts auto-run (`blocksRun === false`); all 13 explicit opt-outs blocked (`blocksRun === true`); zero `"start karo"` / `"shuru karunga"` / `"jab tum"` left in `index.html` or `worker.js`.
5. **Bug C (native tool chaining):** Real `worker.fetch` test with mocked Groq confirmed `mode: "tool"` follow-up sends all `30` native `tools` + `MODE=TOOL_RESULT`, while `mode: "small"` sends no `tools`.
6. **Security & route regressions:** `/api/download` evil Origin `403`, `/api/media/list` unbound `503` + evil Origin `403`, `/api/visionqa` missing key `503`, SSRF `badHost` blocked `100.64.0.1` / `127.0.0.1` / `198.18.0.1` (`400`).
7. **Static regressions:** CSP includes `en.wikipedia.org` + `hi.wikipedia.org`, same-ID key sync (`syncPlain`/`syncSecrets`) preserved untouched, sticky top TTS bar intact, Phase 2/3 tools present.

## NOT Tested (Honest List)
- Live Cloudflare Worker deployment with real provider keys and real E2B cloud sandbox HTTP/ConnectRPC retry of the exact failing prompt.
- Live Android phone cache clear + UI verification of permission card flow and multi-step tool chaining.
- Cloudflare R2 `MEDIA` bucket (`orin-media`) binding (still optional / unbound → graceful `503`).
- Supabase RLS SQL Section 1 (`supabase-rls-check.sql`) & real two-phone sync roundtrip.

## Owner Actions Remaining (Never Paste Keys in Chat)
1. Have Muse AI diff, review, syntax-check, and push `orin-v104-wsfix.zip` as `orin-v104`.
2. On your phone: clear Orin site cache/data so `orin-v104` loads fresh, then retry the same E2B workspace task.
3. Cloudflare (`USAGE` KV + `AI` already confirmed active): optionally create R2 bucket `orin-media` and bind it as `MEDIA` when ready for Phase 3 artifact storage.
4. Supabase (`btokxysmxvjsibprfjyi`): run Section 1 of `supabase-rls-check.sql` and confirm your final choice on same-ID key sync (`keep w/ strict RLS` / `local-only` / `AES-GCM passphrase`).
