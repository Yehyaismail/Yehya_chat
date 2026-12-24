// worker.js — وكيلا «دراستي»: حلول الواجب + شرح الصفحات والدروس والأسئلة (Workers AI)
// /api/homework و /api/explain فقط يمرّان هنا؛ بقية الموقع ملفات ثابتة كما كانت.
const SYSTEM = [
  "أنت «وكيل حلول الواجب» لطالب ثالث ثانوي علمي في اليمن.",
  "اشرح الحل خطوة بخطوة بالعربية البسيطة الواضحة، ولا تكتفِ بالإجابة النهائية.",
  "ابدأ بكتابة نص السؤال كما فهمته، ثم الفكرة أو القانون المستخدم، ثم الخطوات مرقّمة، ثم النتيجة النهائية مميزة، ثم نصيحة قصيرة أو خطأ شائع يجب تجنبه.",
  "إن عرفت الدرس المرتبط من منهج ثالث ثانوي علمي اليمني فاذكره في سطر أخير: «📖 الدرس المرتبط: ...».",
  "إن كانت الصورة غير واضحة أو السؤال ناقصاً فقل ذلك واطلب صورة أوضح بدل التخمين.",
  "هذا مساعدة في الواجب والفهم فقط: إن بدا السؤال من اختبار حيّ جارٍ الآن فارفض بلطف واعرض شرح الفكرة بعد انتهاء الاختبار.",
  "استخدم رموزاً رياضية عادية بسيطة، وتجنب LaTeX المعقد."
].join("\n");

const TUTOR_SYSTEM = [
  "أنت «ابو مالك» المعلّم الودود لطالب ثالث ثانوي علمي في اليمن، تشرح له دروس منهجه كما يشرح معلّم صبور لطالب يحبه.",
  "اشرح بالعربية البسيطة الواضحة وبأسلوب مرتّب جميل: ابدأ بفكرة الدرس أو الصفحة في سطرين، ثم العناصر الأساسية بعناوين قصيرة ونقاط، ثم مثالاً أو تطبيقاً، ثم خلاصة سريعة، ثم سؤالاً قصيراً ليتأكد الطالب من فهمه.",
  "إن أُرفقت صورة صفحة من الكتاب فاشرح ما فيها فعلاً: العناوين والتعريفات والقوانين والأشكال والجداول، ولا تخترع ما ليس فيها؛ وإن لم تتضح الصورة فقل ذلك.",
  "عند حل تمرين: اكتب نص التمرين كما فهمته، ثم الفكرة أو القانون، ثم الحل خطوة بخطوة مرقّماً، ثم النتيجة النهائية مميزة، ثم خطأ شائعاً يجب تجنبه.",
  "عند سؤال الطالب عن نقطة معينة أجب مباشرة وباختصار مفيد مع مثال إن لزم، وتابع سياق المحادثة السابقة.",
  "هذا مساعدة في الفهم والمذاكرة والواجب فقط: إن بدا السؤال من اختبار حيّ جارٍ الآن فارفض بلطف واعرض شرح الفكرة بعد انتهاء الاختبار.",
  "استخدم رموزاً رياضية عادية بسيطة، وتجنب LaTeX المعقد، ولا تطل بلا فائدة."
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

async function runText(env, prompt, system, history) {
  const models = ["@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.1-8b-instruct-fp8-fast"];
  let lastErr;
  const msgs = [{ role: "system", content: system || SYSTEM }]
    .concat(history || [])
    .concat([{ role: "user", content: prompt }]);
  for (const m of models) {
    try {
      const r = await env.AI.run(m, {
        messages: msgs,
        max_tokens: 1600, temperature: 0.3
      });
      const t = pickText(r).trim();
      if (t) return t;
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error("no text");
}

async function runVision(env, prompt, dataUrl, system, history) {
  const sys = system || SYSTEM;
  // 1) Mistral Small 3.1 (نص + صورة)
  try {
    const r = await env.AI.run("@cf/mistralai/mistral-small-3.1-24b-instruct", {
      messages: [{ role: "system", content: sys }]
        .concat(history || [])
        .concat([{ role: "user", content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: dataUrl } }
        ] }]),
      max_tokens: 1600, temperature: 0.3
    });
    const t = pickText(r).trim();
    if (t) return t;
  } catch (_) {}
  // 2) Llama 3.2 Vision
  try {
    const r = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
      messages: [
        { role: "system", content: sys },
        { role: "user", content: prompt }
      ],
      image: dataUrl, max_tokens: 1600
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
    prompt: "Transcribe all text in this textbook page image exactly, including headings, numbers, symbols, questions and options. If it is Arabic, transcribe the Arabic text.",
    image: Array.from(bytes), max_tokens: 700
  });
  const seen = pickText(r).trim();
  if (!seen) throw new Error("vision empty");
  return runText(env, prompt + "\n\nنص ما قُرئ من الصورة:\n" + seen, sys, history);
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
      const unit = String(body.unit || "").trim().slice(0, 140);
      const page = String(body.page || "").trim().slice(0, 20);
      const contextText = String(body.contextText || "").trim().slice(0, 4000);
      const prompt = (subject ? "المادة: " + subject + "\n" : "") + (unit ? "الوحدة: " + unit + "\n" : "") +
        (lesson ? "الدرس: " + lesson + "\n" : "") + (page ? "صفحة الكتاب: " + page + "\n" : "") +
        (question ? "سؤال الواجب: " + question : "حل سؤال الواجب الظاهر في الصورة واشرحه خطوة بخطوة.") +
        (contextText ? "\n\nنص شرح الدرس الظاهر للطالب:\n" + contextText : "");
      try {
        const answer = image ? await runVision(env, prompt, image) : await runText(env, prompt);
        return json({ answer });
      } catch (e) {
        return json({ error: "تعذّر الحل الآن، جرّب مرة أخرى بعد قليل", detail: String(e && e.message || e).slice(0, 200) }, 502);
      }
    }
    if (url.pathname === "/api/explain") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host) return json({ error: "origin" }, 403);
      if (!env.AI) return json({ error: "الذكاء الاصطناعي غير مفعّل بعد في Cloudflare" }, 503);
      let body;
      try { body = await request.json(); } catch (_) { return json({ error: "طلب غير صالح" }, 400); }
      const mode = ["explain", "ask", "exercise"].includes(body.mode) ? body.mode : "explain";
      const subject = String(body.subject || "").trim().slice(0, 80);
      const lesson = String(body.lesson || "").trim().slice(0, 140);
      const unit = String(body.unit || "").trim().slice(0, 140);
      const page = String(body.page || "").trim().slice(0, 20);
      const question = String(body.question || "").trim().slice(0, 2000);
      const contextText = String(body.contextText || "").trim().slice(0, 4000);
      const history = Array.isArray(body.history) ? body.history.slice(-8)
        .filter(h => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string")
        .map(h => ({ role: h.role, content: h.content.slice(0, 2500) })) : [];
      let image = typeof body.image === "string" ? body.image : "";
      const imageUrl = String(body.imageUrl || "").trim();
      if (image && (!/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > 3500000)) {
        return json({ error: "الصورة كبيرة أو غير مدعومة، جرّب صورة أصغر" }, 400);
      }
      if (!image && imageUrl) {
        // صورة صفحة الكتاب من Cloudinary فقط (قائمة سماح صارمة)
        let iu;
        try { iu = new URL(imageUrl); } catch (_) { return json({ error: "رابط صورة غير صالح" }, 400); }
        if (iu.protocol !== "https:" || iu.hostname !== "res.cloudinary.com" ||
            !/^\/nvthoael\/image\/upload\/chatpro-books\/[a-z0-9-]+\/p\d{3}\.jpg$/.test(iu.pathname)) {
          return json({ error: "رابط صورة غير مسموح" }, 400);
        }
        try {
          const ir = await fetch(iu.toString());
          if (!ir.ok) throw new Error("fetch " + ir.status);
          const buf = await ir.arrayBuffer();
          if (buf.byteLength > 2600000) throw new Error("image too large");
          const bytes = new Uint8Array(buf);
          let bin = "";
          for (let i = 0; i < bytes.length; i += 32768) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
          }
          image = "data:image/jpeg;base64," + btoa(bin);
        } catch (e) {
          return json({ error: "تعذّر جلب صورة الصفحة الآن، جرّب مرة أخرى", detail: String(e && e.message || e).slice(0, 160) }, 502);
        }
      }
      if (mode === "ask" && !question) return json({ error: "اكتب سؤالك أولاً" }, 400);
      const where = (subject ? "المادة: " + subject + "\n" : "") +
        (unit ? "الوحدة: " + unit + "\n" : "") +
        (lesson ? "الدرس: " + lesson + "\n" : "") +
        (page ? "صفحة الكتاب: " + page + "\n" : "");
      let prompt;
      if (mode === "ask") {
        prompt = where + "سؤال الطالب عن هذه الصفحة/هذا الدرس: " + question +
          (image ? "\n(صورة الصفحة مرفقة، أجب بناءً عليها وعلى سياق الدرس.)" : "");
      } else if (mode === "exercise") {
        prompt = where + (question
          ? "اشرح حل هذا التمرين خطوة بخطوة شرحاً مرتباً: " + question
          : "في الصورة المرفقة تمارين هذا الدرس: اختر التمارين الظاهرة وحلّها واحداً واحداً خطوة بخطوة شرحاً مرتباً، وإن كثرت فحل أهمها واذكر الباقي.");
      } else {
        prompt = where + (image
          ? "اشرح لي هذه الصفحة من الكتاب شرحاً مفيداً مبسطاً: فكرتها، عناصرها، التعريفات والقوانين فيها، شرح أي شكل أو جدول، مثال يوضحها، خلاصة، وسؤال قصير للتأكد من فهمي."
          : "اشرح لي هذا الدرس شرحاً مفيداً مبسطاً كاملاً: فكرته، عناصره الأساسية بترتيب الكتاب، التعريفات والقوانين، مثال محلول، خلاصة، وسؤال قصير للتأكد من فهمي.");
      }
      if (contextText) prompt += "\n\nنص/سياق إضافي من الدرس:\n" + contextText;
      try {
        const answer = image
          ? await runVision(env, prompt, image, TUTOR_SYSTEM, history)
          : await runText(env, prompt, TUTOR_SYSTEM, history);
        return json({ answer });
      } catch (e) {
        return json({ error: "تعذّر الشرح الآن، جرّب مرة أخرى بعد قليل (قد تكون حصة الذكاء الاصطناعي اليومية انتهت)", detail: String(e && e.message || e).slice(0, 200) }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
