// Mera AI Dost backend. Keys SIRF Cloudflare Worker secrets mein. Code mein key kabhi nahi.
const ALLOWED = ["https://nohara-hub.github.io", "https://personal-ai-website.godanimeindian.workers.dev"];
const hits = new Map();
const PROVIDERS = [
  ["gemini", "GEMINI_API_KEY", "", ["gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash", "gemini-2.5-flash-lite"]],
  ["groq", "GROQ_API_KEY", "https://api.groq.com/openai/v1", ["qwen/qwen3.8-27b", "openai/gpt-oss-120b"]],
  ["mistral", "MISTRAL_API_KEY", "https://api.mistral.ai/v1", ["mistral-small-latest"]],
  ["openrouter", "OPENROUTER_API_KEY", "https://openrouter.ai/api/v1", ["openrouter/free"]],
  ["cerebras", "CEREBRAS_API_KEY", "https://api.cerebras.ai/v1", ["gpt-oss-120b"]],
];

function request(id, base, key, model, messages, think) {
  if (id === "gemini") return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: messages.filter(m => m.role === "system").map(m => m.content).join("\n") || "User ki bhasha mein jawab do." }] },
      contents: messages.filter(m => m.role !== "system").map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: { ...(think && { thinkingConfig: { includeThoughts: true } }) },
      safetySettings: ["HARM_CATEGORY_HARASSMENT","HARM_CATEGORY_HATE_SPEECH","HARM_CATEGORY_SEXUALLY_EXPLICIT","HARM_CATEGORY_DANGEROUS_CONTENT"].map(category => ({ category, threshold: "BLOCK_NONE" })),
    }),
  });
  const extra = !think ? {} : model.startsWith("qwen/") ? { reasoning_format: "parsed", reasoning_effort: "medium" } : {};
  return fetch(base + "/chat/completions", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({ model, messages, stream: true, ...extra }),
  });
}

function parts(j) { // [thinking, jawab]
  const g = j.candidates?.[0]?.content?.parts;
  if (g) return [g.filter(p => p.thought).map(p => p.text || "").join(""), g.filter(p => !p.thought).map(p => p.text || "").join("")];
  const d = j.choices?.[0]?.delta || {};
  let t = d.reasoning || d.reasoning_content || "", a = "";
  if (Array.isArray(d.content)) for (const p of d.content) p.type === "thinking" ? t += [].concat(p.thinking).map(x => x.text ?? x).join("") : a += p.text || "";
  else a = d.content || "";
  return [t, a];
}

export default {
  async fetch(req, env, ctx) {
    if (new URL(req.url).pathname !== "/api/chat") return env.ASSETS.fetch(req);
    const origin = req.headers.get("Origin") || "";
    const h = { "Access-Control-Allow-Origin": ALLOWED.includes(origin) ? origin : ALLOWED[0], "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
    const fail = (error, status) => Response.json({ error }, { status, headers: h });
    if (req.method === "OPTIONS") return new Response(null, { headers: h });
    if (req.method !== "POST") return fail("POST only", 405);
    if (!ALLOWED.includes(origin)) return fail("Ijazat nahi", 403);

    const ip = req.headers.get("CF-Connecting-IP") || "x", now = Date.now();
    const list = (hits.get(ip) || []).filter(t => now - t < 60000);
    if (hits.size > 5000) hits.clear();
    hits.set(ip, [...list, now]);
    if (list.length >= 10 || (env.LIMIT && !(await env.LIMIT.limit({ key: ip })).success)) return fail("Bahut tez bhej rahe ho, 1 minute ruko.", 429);

    const raw = await req.text();
    if (raw.length > 40000) return fail("Chat bahut lambi hai, nayi chat shuru karo.", 413);
    let messages;
    try {
      messages = JSON.parse(raw).messages.slice(-21)
        .filter(m => ["system", "user", "assistant"].includes(m.role) && typeof m.content === "string");
    } catch { return fail("Galat data", 400); }
    if (!messages.length) return fail("Message khali hai", 400);

    let last = "koi key set nahi";
    for (const [id, keyName, base, models] of PROVIDERS) {
      if (!env[keyName]) continue;
      for (const model of models) {
        let r;
        try {
          r = await request(id, base, env[keyName], model, messages, true);
          if (r.status === 400) r = await request(id, base, env[keyName], model, messages, false);
        } catch { last = id + " network"; continue; }
        if (!r.ok) { last = id + " " + r.status; continue; }

        const { readable, writable } = new TransformStream();
        const w = writable.getWriter(), enc = new TextEncoder();
        const out = o => w.write(enc.encode("data: " + JSON.stringify(o) + "\n\n"));
        ctx.waitUntil((async () => {
          try {
            await out({ m: id + " · " + model });
            const rd = r.body.pipeThrough(new TextDecoderStream()).getReader();
            let buf = "";
            for (;;) {
              const { value, done } = await rd.read();
              if (done) break;
              const lines = (buf + value).split("\n");
              buf = lines.pop();
              for (const l of lines) {
                if (!l.startsWith("data:")) continue;
                let j; try { j = JSON.parse(l.slice(5)); } catch { continue; }
                const [t, a] = parts(j);
                if (t || a) await out({ t, a });
              }
            }
          } catch { await out({ e: "Jawab beech mein ruk gaya" }).catch(() => {}); }
          await w.close().catch(() => {});
        })());
        return new Response(readable, { headers: { ...h, "Content-Type": "text/event-stream", "Cache-Control": "no-store" } });
      }
    }
    return fail("Jawab nahi aaya (" + last + ")", 502);
  },
};
