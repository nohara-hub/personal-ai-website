# Mera AI — Personal AI Chat Website

Apni khud ki AI chat website. Free API providers se chalti hai, paisa zero.
Ek provider ki free limit khatm ho jaye to dusra apne aap chal padta hai.

**Code mein koi extra rok-tok (filtering) nahi hai** — model jo jawab deta hai,
wahi seedha dikhta hai. Haan, har company ke model ke andar apni kuch rok hoti
hai, wo is code se nahi hat sakti. Ye baat pehle se saaf hai.

## Files

- `server.py` — backend (sirf Python, koi extra install nahi chahiye)
- `index.html` — chat page (mobile-first, Hindi-friendly)
- `.env.example` — keys daalne ki jagah ka sample
- `run.sh` — chalane ki command
- `personal-ai.service` — VPS par hamesha chalaye rakhne ke liye (systemd)

## Pehle: free API keys banao (ye tumhe khud karna hai)

Har account tumhare apne email se banega. Key kisi ko chat mein mat bhejna —
key sirf VPS ki `.env` file mein jaayegi. Ek key se bhi shuruaat ho jaayegi,
baaki baad mein jod sakte ho.

1. **Google Gemini** (sabse pehle ye banao, free limit achhi hai)
   - Phone/PC par kholo: https://aistudio.google.com/apikey
   - Apne Google account se login karo → "Create API key" dabao → key copy karo.
2. **Groq** (bahut tez jawab)
   - https://console.groq.com/keys → login → "Create API Key" → copy karo.
3. **OpenRouter** (kai free model ek jagah)
   - https://openrouter.ai/keys → login → "Create Key" → copy karo.
   - Dhyaan: sirf `:free` wale model hi free hain, code mein default wahi laga hai.
4. **Cerebras**
   - https://cloud.cerebras.ai → login → API Keys → create → copy karo.
5. **Mistral**
   - https://console.mistral.ai/api-keys → login → "Create new key" → copy karo.

## Chalana (apne computer par test)

```sh
cp .env.example .env     # phir .env kholkar apni keys daalo
sh run.sh
```

Phir browser mein kholo: http://localhost:8080

## VPS par lagana (Oracle VPS)

1. Ye pura folder VPS par bhejo, jaise `/opt/personal-ai-website/`
   (Muse SSH se ye kar dega, tumhe haath lagane ki zaroorat nahi.)
2. VPS par `.env` file banao aur keys daalo:
   ```sh
   cd /opt/personal-ai-website
   cp .env.example .env
   nano .env        # keys daalkar save karo
   ```
3. Hamesha chalaye rakhne ke liye systemd service lagao:
   ```sh
   cp personal-ai.service /etc/systemd/system/
   systemctl daemon-reload
   systemctl enable --now personal-ai
   systemctl status personal-ai
   ```
4. Oracle VPS ke firewall/security list mein port **8080** kholo
   (Oracle Cloud console → instance → subnet security list → ingress rule,
   TCP 8080). VPS ke andar bhi: `ufw allow 8080` agar ufw chal raha ho.
5. Phone se kholo: `http://<VPS-IP>:8080`

Baad mein chaaho to apna domain + HTTPS (Caddy/Nginx) jod sakte hain,
abhi ke liye IP se kaam chalega.

## Dhyaan rahe

- `.env` file kabhi GitHub par mat daalna, kisi ko mat bhejna.
  Key leak ho jaye to usi website par jaakar key delete karke nayi banao.
- Free limit har provider ki alag hoti hai; zyada keys = zyada total limit.
- Website abhi bina password ke hai — jiske paas link/IP hoga wo use kar
  sakega aur tumhari free limit kharch hogi. Link kisi ko mat do.
  Chaaho to baad mein simple password jod denge.
