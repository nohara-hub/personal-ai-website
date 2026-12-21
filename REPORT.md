# Report, round 2 (base: GitHub repo ki files)
## Badla
- Settings: ek grouped list (Account se Search settings tak).
- Plugins: search, Installed / Popular / New & Noteworthy / Small Business, + aur Remove.
- Naye asli plugins: Weather (Open-Meteo), Wikipedia (Hindi). GitHub aur custom MCP pehle jaise.
- "Review code" button: alag AI request code check karti hai (code chalati nahi).
- Voice: 10 minute tak, 45 second ke hisse, fail par baaki hisson ka Retry.
- Usage screen (is device ka count), per-user aur global daily cap (KV `USAGE`; `USER_DAILY_LIMIT` 200, `DAILY_LIMIT` 1000).
- Logout/Switch account par local chats saaf. Service worker /api/ cache nahi karta.
- Round 1: login URL aur ghtoken script bug, nakli connectors, OAuth state. Gemini safety owner ke kehne par BLOCK_NONE hi hai.
## Audit mein mili kamiyan
Upar wale sab theek. Baaki: GitHub token localStorage mein aur scope bada; Supabase RLS verify nahi; chat sync errors chup rehte hain; login prompt() se hota hai; client apna system prompt bhej sakta hai.
## Test
Syntax + 9 automated tests (mock backend + jsdom UI). NAHI hue: asli browser/mobile look, mic recording aur 45s cut, asli login, GitHub, MCP, weather, wiki, reviewer, notifications.
## Adhura aur wajah
- Gmail/Drive/Calendar/Outlook: Google/Microsoft OAuth app, consent verification aur owner secrets chahiye.
- Shop/Expedia/Booking: partner API access chahiye. iCloud: public API nahi. Ye "Unavailable" dikhte hain.
- Code agent jo code chala kar test kare: sandbox server chahiye.
- Verify age, Ads controls, Codex: asli feature nahi, saaf likha hai.
- Voice audio page reload ke baad recover nahi hota; bilkul chup hissa Retry dikha sakta hai.
- Per-model manual picker nahi (provider picker hai).
- Daily cap KV ke bina band; KV count approximate. Apni API key wale messages server limit mein nahi aate.
- Photo upload browser se nahi hua, isliye screenshot description se kaam hua hai; asli photos Claude ko nahi mili.
