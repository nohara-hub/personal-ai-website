# Orin — Phase 2 Report (Coding Agent Core + Compact Sticky Top TTS Bar)

## Base & Version
- **Base used:** Live `orin-v101-live-2026-12-30.zip` (commit `414e14cd`, `sw.js` `orin-v101`). Rollback commit: `v100` (`ac2cd1ac`).
- **New version:** `sw.js` bumped to **`orin-v102`**.
- **Phase status:** **Phase 2 (Coding Agent Core) + Compact Sticky Top TTS Bar complete.** Phase 3 (Video & Media Pipeline) has **NOT** started.
- **Owner decision preserved:** Same-ID key sync without sync password (`syncPlain()` / `syncSecrets()`) is **intentionally preserved untouched** with warning comment + `supabase-rls-check.sql`. Owner choice still pending: keep with strict RLS / local-only / AES-GCM passphrase.

## What Changed in Phase 2

### 1. Compact Sticky Top TTS Bar (`index.html`)
- `#ttsbar` is now strictly `position: sticky; top: 0; z-index: 25` below `<header>` so it stays pinned while scrolling.
- Sleek single-line ~44px pill layout on mobile (360px+):
  `[ ▶/❚❚ ]  [ −10 ]  [ ━━━●───── ]  [ +10 ]  [ 0:03 ]  [ ✕ ]`
- Compact `32–34px` play circle (with subtle loading pulse while preparing audio), compact `−10`/`+10` skip pills, short current time `0:03` (full `0:03 / 0:12` in tooltip), giving the seek range slider generous width.
- `.astatus` row is **hidden** during normal loading/playback/finished states and only expands on real errors (`ctl.err = true`).
- Translated remaining TTS aria-labels (`Back 10 seconds`, `Forward 10 seconds`).

### 2. Phase 2 Coding Agent Core (`worker.js` + `index.html`)
All tools run securely inside the persistent E2B Linux workspace (`~/orin/workspace` + `~/orin/jobs`) via existing `/api/linux` (`op` dispatch) with strict path traversal guards (`safeRelPath`), POSIX single-quote escaping (`shQuote`), UTF-8 safe base64 file payloads, `safeJobId`, and `safeGitRef`:
- **`fs_tree`** — Directory tree listing (skips `node_modules`, `.git`, `__pycache__`, `dist`).
- **`fs_read`** — Line-numbered ranged file reader.
- **`fs_write`** — UTF-8 safe file creation/overwrite inside workspace.
- **`fs_patch`** — Exact surgical search/replace returning unified diff (fails with exit `3` if missing, exit `4` if ambiguous unless `all: true`).
- **`fs_search`** — Repo search via `rg` (or `grep -rn` fallback), capped cleanly.
- **`git_checkpoint`** — `init`, `status`, `log`, `diff`, `checkpoint` (commit restore point), and `rollback` (auto-saves previous state on a `backup-<ts>` branch before `git reset --hard`).
- **`job_run`** — Async background command runner (`start` with **`keepAlive: true`** so sandbox is NOT paused while job runs, `status`, `logs`, `list`, `cancel`).
- **`verify_run`** — Auto-detect or explicit verification (`auto`, `node`, `python`, `pytest`, `npm`, `shell`).
- **`qa_browser`** — Headless Playwright check returning JSON `{ ok, title, consoleErrors, pageErrors, textPreview }` (or clean structured error with install hint if Playwright isn't installed).

**Permission & Safety Gates (`index.html`):**
- Read-only workspace tools (`fs_tree`, `fs_read`, `fs_search`, `git_checkpoint` `status`/`log`/`diff`, `job_run` `status`/`logs`/`list`) can be retried/allowed safely.
- **All mutating/destructive tools** (`fs_write`, `fs_patch`, `git_checkpoint` `checkpoint`/`rollback`, `job_run` `start`/`cancel`, `verify_run`, `qa_browser`, `linux`) require `linuxOK` intent and **always** show a clear permission card (file path + patch diff preview, rollback backup warning, or exact command).
- All 9 Phase 2 tools added to `NATIVE_TOOLS` (`worker.js`, total 26 native tool declarations) and `TOOLNAMES` (`index.html`) so `stripTool()` cleans both fenced and bare calls.
- Runtime system prompt stayed lean (**`2,720` chars**, still **~50% smaller** than old v100 `5,484`-char baseline!).

### 3. Packaging & Hygiene
- `sw.js` bumped to `orin-v102`.
- Excluded `__pycache__` from `orin-phase2.zip`.

## Verification Performed (Real Execution + Regressions)
- **Syntax checks (`apply_phase2.py`):** `index.html` script[0..2], `worker.js`, `sw.js` → **all exit 0**.
- **Phase 2 Suite (`node verify_phase2.mjs`) → `10/10 PASSED (exit 0)`:**
  - Security guards rejected all 7 malicious inputs (`../etc/passwd`, `/etc/passwd`, `a/../../b`, bad search path, `--exec=id` git ref, `a;rm -rf /` jobId, `javascript:` URL).
  - **Real Linux execution** inside isolated temp `HOME`: `fs_write` (UTF-8 Hindi + JS), `fs_tree`, `fs_read` (line numbers), `fs_search` (`rg`/`grep`).
  - **Real Linux execution**: `fs_patch` emitted unified diff; missing search → exit `3`; ambiguous search → exit `4`.
  - **Real Linux execution**: `git_checkpoint` init → commit → modify → diff → rollback restored file & saved `backup-*` branch.
  - **Real Linux execution**: `job_run` `start` (`keepAlive: true`) → `status` (`running`, live log tail) → `list` → `cancel` cleanly.
  - **Real Linux execution**: `verify_run` passed valid JS and failed broken Python with non-zero exit.
  - `qa_browser` returned clean JSON error for missing file.
  - Compact sticky top TTS bar CSS (`position:sticky;top:0`), exact order `[play][-10][slider][+10][time][x]`, error-only `.astatus`, English labels.
  - Regressions: runtime system prompt `2,720` chars (<`3,500`), `26` native tool declarations (`fs_read` emitted as `{ tc }`), `/api/metrics` zero-leak, `/api/download` (`evil=403`), SSRF `badHost` (`0` upstream fetches for `127.0.0.1`, `100.64.0.1`, `198.18.0.1`), CSP `connect-src` (`hi` + `en` Wikipedia), `stripTool()` strips `fs_patch` + `zip_read`, same-ID key sync preserved, `free`/`server` lockout fix intact, `sw.js` `orin-v102`, `server.py` `py_compile` exit 0.

## NOT Tested (Honest List)
- Live Cloudflare Worker deployment with real provider keys & real `USAGE` KV binding.
- Real E2B cloud sandbox HTTP/ConnectRPC protocol (`sandbox.e2b.app/process.Process/Start`) with a real `e2b_...` API key — workspace shell scripts were executed directly on local Linux, NOT over live E2B network.
- Live Playwright execution inside E2B (Playwright may need one-time install via `job_run`).
- Live phone cache clear + live TTS playback/seek bar visual test on a physical Android phone.
- Supabase RLS SQL Section 1 & real two-phone sync roundtrip.
- Phase 3 (Video/Media Pipeline: Blender/FFmpeg/R2/Vision QA) — NOT started.

## Exact Owner Actions Next
1. **Before pushing:** Have Muse AI diff `orin-phase2.zip` against live `v101` (`414e14cd`), run its own review/tests, and push (bump live to `orin-v102`).
2. **On your phone:** Clear site data/cache for Orin so the old cached Hinglish UI (`Auto (behtar)`, bulky inline `Jawab ki awaaz`) is replaced by `orin-v102`, then test the new sticky top TTS pill (`−10`/`+10`/seek).
3. **Supabase Dashboard (`btokxysmxvjsibprfjyi`):** Run **Section 1** of `supabase-rls-check.sql` and confirm your final choice for **same-ID key sync** (`keep w/ strict RLS` / `local-only` / `AES-GCM passphrase`).
4. **Cloudflare Dashboard:** Confirm `USAGE` KV binding is active and check Worker Logs once after deploy.
5. **For Phase 2 live test:** Add your free E2B API key under `General → Manage API keys → E2B Linux` (never paste keys in chat), then test `"start: create a hello.js file in workspace, patch it, checkpoint it, and run verify_run"`.
