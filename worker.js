// Mera AI Dost backend (Cloudflare Worker, free plan)
// Keys live ONLY in Worker secrets (Settings > Variables and secrets).
// Never put a key in this file or in the public repo.
// Secrets used if present: GEMINI_API_KEY, GROQ_API_KEY, MISTRAL_API_KEY,
// OPENROUTER_API_KEY, CEREBRAS_API_KEY, ZAI_API_KEY, SILICONFLOW_API_KEY, HF_API_KEY
const ALLOWED_ORIGINS = [
  "https://nohara-hub.github.io",
  "https://personal-ai-website.godanimeindian.workers.dev",
];
const hits = new Map(); // simple per-IP rate limit (best effort)
function cors(origin) {
  const ok = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": ok,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
  };
}
const PROVIDERS = [
  { name: "gemini", key: "GEMINI_API_KEY", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", models: ["gemini-flash-latest", "gemini-3.5-flash-lite"] },
  { name: "groq", key: "GROQ_API_KEY", url: "https://api.groq.com/openai/v1/chat/completions", models: ["qwen/qwen3.8-27b", "openai/gpt-oss-120b"] },
  { name: "mistral", key: "MISTRAL_API_KEY", url: "https://api.mistral.ai/v1/chat/completions", models: ["mistral-small-latest"] },
  { name: "openrouter", key: "OPENROUTER_API_KEY", url: "https://openrouter.ai/api/v1/chat/completions", models: ["openrouter/free"] },
  { name: "cerebras", key: "CEREBRAS_API_KEY", url: "https://api.cerebras.ai/v1/chat/completions", models: ["gpt-oss-120b"] },
  { name: "glm", key: "ZAI_API_KEY", url: "https://api.z.ai/api/paas/v4/chat/completions", models: ["glm-4.7-flash"] },
  { name: "siliconflow", key: "SILICONFLOW_API_KEY", url: "https://api.siliconflow.com/v1/chat/completions", models: ["Qwen/Qwen3-8B"] },
];
export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const url = new URL(req.url);
    if (url.pathname !== "/api/chat") return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Not found", { status: 404 });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
    if (req.method !== "POST") return new Response(JSON.stringify({ error: "POST only" }), { status: 405, headers: cors(origin) });
    const ip = req.headers.get("CF-Connecting-IP") || "x";
    const now = Date.now();
    const list = (hits.get(ip) || []).filter(t => now - t < 60000);
    if (list.length >= 20) return new Response(JSON.stringify({ error: "Bahut tez bhej rahe ho, thoda ruko." }), { status: 429, headers: cors(origin) });
    list.push(now); hits.set(ip, list);
    let body;
    try { body = await req.json(); } catch { return new Response(JSON.stringify({ error: "Galat data" }), { status: 400, headers: cors(origin) }); }
    const messages = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
    if (!messages.length) return new Response(JSON.stringify({ error: "Message khali hai" }), { status: 400, headers: cors(origin) });
    let lastErr = "Koi key set nahi hai";
    for (const p of PROVIDERS) {
      const key = env[p.key];
      if (!key) continue;
      for (const model of p.models) {
        try {
          const r = await fetch(p.url, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key },
            body: JSON.stringify({ model, messages, ...(p.name==="gemini"?{extra_body:{google:{thinking_config:{include_thoughts:true}}}}:{}), ...(p.name==="groq"?{reasoning_format:"parsed"}:{}) }),
          });
          const data = await r.json().catch(() => ({}));
          const msg = data?.choices?.[0]?.message || {};
          let think = msg.reasoning || msg.reasoning_content || "", text = "";
          if (Array.isArray(msg.content)) for (const part of msg.content){
            if (part.type==="thinking") think += [].concat(part.thinking).map(t=>t.text ?? t).join("");
            else text += part.text || "";
          } else text = msg.content || "";
          text = text.replace(/<(think|thought)>([\s\S]*?)<\/\1>/g,(_,a,t)=>{ think += t; return "" }).trim();
          if (r.ok && text) return new Response(JSON.stringify({ reply: text, think: String(think).trim(), provider: p.name, model }), { headers: cors(origin) });
          lastErr = p.name + " " + r.status;
        } catch (e) { lastErr = p.name + " network"; }
      }
    }
    return new Response(JSON.stringify({ error: "Jawab nahi aaya (" + lastErr + ")" }), { status: 502, headers: cors(origin) });
  },
};
