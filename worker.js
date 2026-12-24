// worker.js — وكيل حلول الواجب داخل «دراستي» (Workers AI)
// /api/homework فقط يمرّ هنا؛ بقية الموقع ملفات ثابتة كما كانت.
const SYSTEM = [
  "أنت «وكيل حلول الواجب» لطالب ثالث ثانوي علمي في اليمن.",
  "اشرح الحل خطوة بخطوة بالعربية البسيطة الواضحة، ولا تكتفِ بالإجابة النهائية.",
  "ابدأ بكتابة نص السؤال كما فهمته، ثم الفكرة أو القانون المستخدم، ثم الخطوات مرقّمة، ثم النتيجة النهائية مميزة، ثم نصيحة قصيرة أو خطأ شائع يجب تجنبه.",
  "إن عرفت الدرس المرتبط من منهج ثالث ثانوي علمي اليمني فاذكره في سطر أخير: «📖 الدرس المرتبط: ...».",
  "إن كانت الصورة غير واضحة أو السؤال ناقصاً فقل ذلك واطلب صورة أوضح بدل التخمين.",
  "هذا مساعدة في الواجب والفهم فقط: إن بدا السؤال من اختبار حيّ جارٍ الآن فارفض بلطف واعرض شرح الفكرة بعد انتهاء الاختبار.",
  "استخدم رموزاً رياضية عادية بسيطة، وتجنب LaTeX المعقد."
].join("\n");

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function pickText(r) {
  if (!r) return "";
  if (typeof r === "string") return r;
  return r.response || r.result || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content) || "";
}

async function runText(env, prompt) {
  const models = ["@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.1-8b-instruct-fp8-fast"];
  let lastErr;
  for (const m of models) {
    try {
      const r = await env.AI.run(m, {
        messages: [{ role: "system", content: SYSTEM }, { role: "user", content: prompt }],
        max_tokens: 1400, temperature: 0.3
      });
      const t = pickText(r).trim();
      if (t) return t;
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error("no text");
}

async function runVision(env, prompt, dataUrl) {
  // 1) Mistral Small 3.1 (نص + صورة)
  try {
    const r = await env.AI.run("@cf/mistralai/mistral-small-3.1-24b-instruct", {
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: dataUrl } }
        ] }
      ],
      max_tokens: 1400, temperature: 0.3
    });
    const t = pickText(r).trim();
    if (t) return t;
  } catch (_) {}
  // 2) Llama 3.2 Vision
  try {
    const r = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: prompt }
      ],
      image: dataUrl, max_tokens: 1400
    });
    const t = pickText(r).trim();
    if (t) return t;
  } catch (_) {}
  // 3) LLaVA يقرأ الصورة ثم نموذج نصي يشرح بالعربية
  const b64 = dataUrl.split(",")[1] || "";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const r = await env.AI.run("@cf/llava-hf/llava-1.5-7b-hf", {
    prompt: "Transcribe the homework question in this image exactly, including all numbers, symbols and options. If it is Arabic, transcribe the Arabic text.",
    image: Array.from(bytes), max_tokens: 700
  });
  const seen = pickText(r).trim();
  if (!seen) throw new Error("vision empty");
  return runText(env, prompt + "\n\nنص السؤال كما قُرئ من الصورة:\n" + seen);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/homework") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host) return json({ error: "origin" }, 403);
      if (!env.AI) return json({ error: "الذكاء الاصطناعي غير مفعّل بعد في Cloudflare" }, 503);
      let body;
      try { body = await request.json(); } catch (_) { return json({ error: "طلب غير صالح" }, 400); }
      const question = String(body.question || "").trim().slice(0, 2000);
      const subject = String(body.subject || "").trim().slice(0, 60);
      const lesson = String(body.lesson || "").trim().slice(0, 120);
      const image = typeof body.image === "string" ? body.image : "";
      if (!question && !image) return json({ error: "اكتب السؤال أو أرفق صورة" }, 400);
      if (image && (!/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > 3500000)) {
        return json({ error: "الصورة كبيرة أو غير مدعومة، جرّب صورة أصغر" }, 400);
      }
      const prompt = (subject ? "المادة: " + subject + "\n" : "") + (lesson ? "الدرس: " + lesson + "\n" : "") +
        (question ? "سؤال الواجب: " + question : "حل سؤال الواجب الظاهر في الصورة واشرحه خطوة بخطوة.");
      try {
        const answer = image ? await runVision(env, prompt, image) : await runText(env, prompt);
        return json({ answer });
      } catch (e) {
        return json({ error: "تعذّر الحل الآن، جرّب مرة أخرى بعد قليل", detail: String(e && e.message || e).slice(0, 200) }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
