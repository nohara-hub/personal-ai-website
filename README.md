# Mera AI Dost

Website + install hone wala app. Server nahi. Har user apni key daalta hai.

## 1. Website (GitHub Pages)
Saari files repo mein daalo (dono icon bhi). **Settings → Pages → Deploy from a branch → main**.

## 2. Phone mein install (PWA)
Website Chrome mein kholo → ⋮ → **Install app / Add to Home screen**. Chat ke liye internet chahiye.
Download ki hui `index.html` seedhi kholne par install nahi hota.

## 3. APK
1. https://www.pwabuilder.com par apni website ka link daalo → **Package for stores → Android**.
2. APK download karke phone mein install karo.
3. Signing key sambhal kar rakho, GitHub par mat daalo.
4. Upar address bar hatane ke liye `assetlinks.json` ko `TUMHARA-NAAM.github.io/.well-known/` par rakhna padta hai (usi naam wali alag repo, saath mein `.nojekyll` file).

## Key
Key daalte hi save ho jaati hai. Browser data saaf karne ya app data mitane par dobara daalni padegi.

## Providers
- GitHub Models 30 July 2026 ko band ho gaya, isliye nahi joda.
- Cerebras sirf trial hai.
- Z.ai, SiliconFlow, Cerebras: browser (CORS) pakka nahi. "Connect nahi hua" aaye to ye server ke bina shayad na chalein.
- SiliconFlow free model ke liye pehchaan verification maang sakta hai.

## 4. Ads (AdSense)
**Chahiye:** umar 18+ (warna maa-baap apply karein), apna asli content, Privacy Policy, About, Contact page. Apna domain lena behtar hai.
**Ad kahan:** `index.html` mein `<div id="ad">` (header ke neeche). Chat ke andar ya Bhejo button ke paas mat lagao.

**Approve hone ke baad:**
1. `Content-Security-Policy` wali meta line hatao (ye ads rok deti hai).
2. `id="ad"` se `hidden` hatao aur AdSense ka diya code us div mein chipkao.
3. APK/installed app mein ad code mat chalao (niyam ka jhanjhat). Code ko `if (!matchMedia("(display-mode: standalone)").matches)` ke andar load karo.
4. `ads.txt` domain ke root par rakho.

**Sach:**
- Sirf chat box wali site ko "low value content" bol kar reject kiya ja sakta hai. Hindi guide/lekh wale pages banao.
- AdSense script usi page par chalta hai, isliye wo takneeki roop se saved key padh sakta hai. CSP hatane se suraksha aur kam hoti hai. Users ko ye batao.
- App mein content filter nahi hai. Galat content wale page par ads se account band ho sakta hai.
- Payment $100 jama hone par. Kam visitors par isme mahino ya saal lag sakte hain.
- Europe/UK visitors ke liye consent banner chahiye.
- GitHub Pages online business hosting ke liye nahi bana; kamai badhe to doosri hosting lo.
