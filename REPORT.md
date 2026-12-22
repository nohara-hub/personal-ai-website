# Report, round 2 (base: GitHub repo ki files)
## Round 3 (neeche ke purane notes se jahan farq ho, ye sahi hai)
- Plugins: search ke paas + (custom MCP, skill likho/upload/GitHub repo). Skills isi page par; menu ka Skills button chhupaya.
- Connectors: GitHub, Gmail/Outlook (sirf draft), Calendar (event form), Spotify (search link), Slack/Discord (webhook message), Notion (sirf search), Weather, Wikipedia.
- Hataye: Drive, Dropbox (OAuth app chahiye); Shop, Expedia, Booking, iCloud, Business; Settings se Verify age, Codex, Ads controls.
- Webhook/token browser localStorage mein; Slack/Notion worker se jate hain, save nahi hote. Logout par hat jate hain.
- Custom MCP mein login/auth header support nahi.
- Automated tests mock/jsdom hain; asli Slack, Discord, Notion, GitHub, mobile look TEST NAHI HUA.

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

## Round 5: Orin
- Renamed to Orin everywhere (title, manifest, header, sidebar, prompts, README). New ring logo (icon.svg + 4 PNGs).
- Whole interface, messages and worker errors are now English. The AI itself still replies in the user's language.
- Not translated: code comments, and the older server.py. app.html now just redirects to the main page.
