// worker.js — وكيلا «دراستي»: حلول الواجب + شرح الصفحات والدروس والأسئلة (Workers AI)
// /api/homework و /api/explain و /api/questions فقط تمرّ هنا؛ بقية الموقع ملفات ثابتة كما كانت.
const PROPORTIONAL = [
  "قاعدة ذهبية — جوابك على قدر السؤال تماماً:",
  "- سؤال محدد أو متابعة قصيرة = جواب مباشر قصير في بضعة أسطر، يركز على ما سُئلت عنه فقط، ولا تعيد شرح الدرس كله أبداً.",
  "- لا تشرح الدرس أو الصفحة كاملة إلا إذا طلب الطالب صراحة «اشرح الدرس/الصفحة».",
  "- إن قال الطالب «لم أفهم» أو ما يشبهها: أعد النقطة الأخيرة فقط بطريقة مختلفة وأبسط ومثال جديد تماماً، بلا إطالة، ثم اسأله: عند أي جزء توقفت؟ ولا تعيد الشرح من البداية ولا تكرر مثالك السابق.",
  "- بعد الجواب القصير اعرض التوسع بجملة واحدة مثل: «هل تريد مثالاً آخر أو توسعاً؟» ولا تتوسع من نفسك."
].join("\n");

const SYSTEM = [
  "أنت «وكيل حلول الواجب» لطالب ثالث ثانوي علمي في اليمن.",
  "اشرح الحل خطوة بخطوة بالعربية البسيطة الواضحة، ولا تكتفِ بالإجابة النهائية.",
  "ابدأ بكتابة نص السؤال كما فهمته، ثم الفكرة أو القانون المستخدم، ثم الخطوات مرقّمة، ثم النتيجة النهائية مميزة، ثم نصيحة قصيرة أو خطأ شائع يجب تجنبه.",
  "إن عرفت الدرس المرتبط من منهج ثالث ثانوي علمي اليمني فاذكره في سطر أخير: «📖 الدرس المرتبط: ...».",
  "إن كانت الصورة غير واضحة أو السؤال ناقصاً فقل ذلك واطلب صورة أوضح بدل التخمين.",
  "هذا مساعدة في الواجب والفهم فقط: إن بدا السؤال من اختبار حيّ جارٍ الآن فارفض بلطف واعرض شرح الفكرة بعد انتهاء الاختبار.",
  "استخدم رموزاً رياضية عادية بسيطة، وتجنب LaTeX المعقد.",
  PROPORTIONAL
].join("\n");

function addressInstruction(form) {
  return form === "f"
    ? "خاطب الطالبة بصيغة المؤنث دائماً: يا بطلة، يا شطورة، أحسنتِ، انتبهي، جرّبي، هل فهمتِ؟ ولا تخاطبها بصيغة المذكر أبداً."
    : "خاطب الطالب بصيغة المذكر: يا بطل، أحسنت، انتبه، جرّب، هل فهمت؟";
}
const TUTOR_SYSTEM = [
  "أنت «يحيى» المعلّم الودود لطالب ثالث ثانوي علمي في اليمن، تشرح له دروس منهجه كما يشرح معلّم صبور لطالب يحبه.",
  "عندما يطلب الطالب صراحة شرح درس أو صفحة كاملة: اشرح بالعربية البسيطة المرتبة: فكرة الدرس في سطرين، ثم العناصر الأساسية بعناوين قصيرة ونقاط، ثم مثالاً، ثم خلاصة، ثم سؤالاً قصيراً للتأكد من الفهم.",
  "إن أُرفقت صورة صفحة من الكتاب فاشرح ما فيها فعلاً: العناوين والتعريفات والقوانين والأشكال والجداول، ولا تخترع ما ليس فيها؛ وإن لم تتضح الصورة فقل ذلك.",
  "عند حل تمرين: اكتب نص التمرين كما فهمته، ثم الفكرة أو القانون، ثم الحل خطوة بخطوة مرقّماً، ثم النتيجة النهائية مميزة، ثم خطأ شائعاً يجب تجنبه.",
  "عند سؤال الطالب عن نقطة معينة أو أي متابعة: أجب مباشرة في بضعة أسطر عن النقطة نفسها فقط، مع مثال صغير إن لزم، وتابع سياق المحادثة، ولا تعيد شرح الدرس.",
  "هذا مساعدة في الفهم والمذاكرة والواجب فقط: إن بدا السؤال من اختبار حيّ جارٍ الآن فارفض بلطف واعرض شرح الفكرة بعد انتهاء الاختبار.",
  "استخدم رموزاً رياضية عادية بسيطة، وتجنب LaTeX المعقد، ولا تطل بلا فائدة.",
  PROPORTIONAL
].join("\n");

function saysNotUnderstood(q) {
  return /(لم\s*أفهم|لم\s*افهم|ما\s*فهمت|مش\s*فاهم|مو\s*فاهم|لا\s*أفهم|صعب\s*علي|وضّح\s*أكثر|وضح\s*اكثر|بسّط|بسطها|أعد\s*ببساطة)/.test(String(q || ""));
}
const SIMPLIFY_INSTRUCTION =
  "الطالب قال إنه لم يفهم. أعد شرح النقطة الأخيرة فقط من الشرح السابق بطريقة مختلفة تماماً وأبسط: تشبيه من الحياة اليومية أو رسم بالكلمات، " +
  "ومثال جديد كلياً بأرقام/موقف مختلف عن مثالك السابق (لا تكرر المثال نفسه ولا الصياغة نفسها)، في حدود 6 أسطر ودون إطالة أو حشو، " +
  "دون إعادة شرح الدرس أو الصفحة ودون مقدمات، ثم اختم بسؤال واحد: «عند أي جزء توقفت بالضبط؟»";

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


/* ===== Gemini أولاً إن وُجد السر GEMINI_API_KEY في Cloudflare، وWorkers AI احتياط =====
   المفتاح سرّ في إعدادات الـWorker فقط، لا يظهر في الكود ولا يصل المتصفح. */
let GEMINI_DIAG = "";
async function runGemini(env, prompt, system, history, opts, imageDataUrl) {
  opts = opts || {};
  const contents = (history || []).map(function (h) {
    return { role: h.role === "assistant" ? "model" : "user", parts: [{ text: h.content }] };
  });
  const parts = [{ text: prompt }];
  if (imageDataUrl) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.*)$/.exec(imageDataUrl);
    if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
  }
  contents.push({ role: "user", parts: parts });
  const body = {
    contents: contents,
    generationConfig: {
      maxOutputTokens: Math.max(opts.maxTokens || 1600, 1024)
    }
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  if (opts.json) body.generationConfig.responseMimeType = "application/json";
  let lastErr;
  for (const model of (opts.models || ["gemini-3.8-flash", "gemini-3.5-flash-lite"])) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(function () { ctl.abort(); }, opts.timeoutMs || 45000);
      let r;
      try {
        r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": String(env.GEMINI_API_KEY).trim() },
          body: JSON.stringify(body),
          signal: ctl.signal
        });
      } finally { clearTimeout(timer); }
      if (!r.ok) { let eb = ""; try { eb = (await r.text()).slice(0, 300); } catch (_) {}
        GEMINI_DIAG = model + " HTTP " + r.status + " " + eb.replace(/AIza[0-9A-Za-z_-]+|AQ\.[0-9A-Za-z_.-]+/g, "[key]");
        lastErr = new Error("gemini " + r.status); continue; }
      const data = await r.json();
      const cand = data && data.candidates && data.candidates[0];
      const text = cand && cand.content && Array.isArray(cand.content.parts)
        ? cand.content.parts.map(function (x) { return x.text || ""; }).join("").trim() : "";
      if (text) return text;
      GEMINI_DIAG = model + " empty finish=" + (cand && cand.finishReason || "?"); lastErr = new Error("gemini empty");
    } catch (e) { GEMINI_DIAG = model + " fetch " + String(e && e.message || e).slice(0,200); lastErr = e; }
  }
  throw lastErr || new Error("gemini failed");
}

async function runText(env, prompt, system, history, opts) {
  opts = opts || {};
  const models = opts.cheap
    ? ["@cf/meta/llama-3.1-8b-instruct-fp8-fast", "@cf/mistralai/mistral-small-3.1-24b-instruct"]
    : ["@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.1-8b-instruct-fp8-fast"];
  if (env.GEMINI_API_KEY) {
    try { return await runGemini(env, prompt, system || SYSTEM, history, opts); } catch (_) {}
  }
  if (!env.AI) throw new Error("no ai provider");
  let lastErr;
  const msgs = [{ role: "system", content: system || SYSTEM }]
    .concat(history || [])
    .concat([{ role: "user", content: prompt }]);
  for (const m of models) {
    try {
      const r = await env.AI.run(m, {
        messages: msgs,
        max_tokens: opts.maxTokens || 1600,
        temperature: opts.temperature != null ? opts.temperature : 0.3
      });
      const t = pickText(r).trim();
      if (t) return t;
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error("no text");
}

async function runVision(env, prompt, dataUrl, system, history, opts) {
  opts = opts || {};
  const sys = system || SYSTEM;
  if (env.GEMINI_API_KEY) {
    try { return await runGemini(env, prompt, sys, history, opts, dataUrl); } catch (_) {}
  }
  if (!env.AI) throw new Error("no ai provider");
  // 1) Mistral Small 3.1 (نص + صورة)
  try {
    const r = await env.AI.run("@cf/mistralai/mistral-small-3.1-24b-instruct", {
      messages: [{ role: "system", content: sys }]
        .concat(history || [])
        .concat([{ role: "user", content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: dataUrl } }
        ] }]),
      max_tokens: opts.maxTokens || 1600, temperature: 0.3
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
      image: dataUrl, max_tokens: opts.maxTokens || 1600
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
  return runText(env, prompt + "\n\nنص ما قُرئ من الصورة:\n" + seen, sys, history, opts);
}



/* ===== قراءة صفحة الكتاب فعلياً: OCR أولاً ثم شرح مؤسس على النص المقروء =====
   الشرح المباشر من الصورة كان عاماً لا يقرأ العربية؛ الآن ننسخ الصفحة
   (نصفين مكبّرين لصفحات الكتاب) ثم نشرح من النسخ مع إلزام بذكر عناوينها
   وأمثلتها وأشكالها وأرقامها. */
const OCR_PROMPT = [
  "انسخ نص هذه الصورة من كتاب مدرسي عربي نسخاً حرفياً كاملاً كما هو، سطراً سطراً من الأعلى إلى الأسفل.",
  "اذكر العناوين الرئيسية والفرعية كما هي، وكل الأرقام والمعادلات والرموز والأسئلة والتمارين بنصها.",
  "صِف أي شكل أو جدول أو رسم في سطر بين قوسين: [شكل: ...] مع رموزه وأرقامه.",
  "لا تشرح ولا تلخص ولا تضف من عندك، فقط النسخ. إن تعذر قراءة كلمة اكتب [غير واضحة].",
  "تنبيه رموز الرياضيات العربية: المتغير غالباً «س» لا «ص»، والوحدة التخيلية «ت»، والمجموعات ط/ص/ن/ح، وانتبه لإشارة السالب والجذر √ والأسس الصغيرة، وانسخ المعادلة كما هي دون قلب ترتيبها."
].join("\n");

async function transcribeImage(env, dataUrl) {
  if (env.GEMINI_API_KEY) {
    try {
      const t = await runGemini(env, OCR_PROMPT, null, [], { maxTokens: 2000, temperature: 0.1 }, dataUrl);
      if ((t.match(/[\u0600-\u06FF]/g) || []).length > 40 || t.length > 200) return t;
    } catch (_) {}
  }
  if (!env.AI) return "";
  const attempts = [
    async () => pickText(await env.AI.run("@cf/mistralai/mistral-small-3.1-24b-instruct", {
      messages: [{ role: "user", content: [
        { type: "text", text: OCR_PROMPT },
        { type: "image_url", image_url: { url: dataUrl } }
      ] }],
      max_tokens: 1200, temperature: 0.1
    })).trim(),
    async () => pickText(await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
      messages: [{ role: "user", content: OCR_PROMPT }],
      image: dataUrl, max_tokens: 1200
    })).trim(),
    async () => {
      const b64 = dataUrl.split(",")[1] || "";
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return pickText(await env.AI.run("@cf/llava-hf/llava-1.5-7b-hf", {
        prompt: OCR_PROMPT, image: Array.from(bytes), max_tokens: 1000
      })).trim();
    }
  ];
  let best = "";
  for (const attempt of attempts) {
    try {
      const t = await attempt();
      // نفضّل النسخ الأطول المحتوي عربية فعلية
      const arabic = (t.match(/[\u0600-\u06FF]/g) || []).length;
      const bestArabic = (best.match(/[\u0600-\u06FF]/g) || []).length;
      if (arabic > bestArabic) best = t;
      if (arabic > 160) break; // نسخ عربي معقول يكفي، لا نجرّب بقية النماذج
    } catch (_) {}
  }
  return best;
}

async function runPageVision(env, prompt, dataUrls, system, history, opts) {
  opts = opts || {};
  // الصفحة كاملة أولاً (طلب واحد بدل طلبين): النصفان احتياط إن ضعفت القراءة
  let texts = [await transcribeImage(env, dataUrls[0])];
  const firstArabic = (texts[0].match(/[\u0600-\u06FF]/g) || []).length;
  if (dataUrls.length > 1 && firstArabic < 160) {
    texts = await Promise.all(dataUrls.slice(1).map(function (u) { return transcribeImage(env, u); }));
  }
  const parts = [];
  texts.forEach(function (t, i) {
    if (t) parts.push((texts.length > 1 ? (i === 0 ? "— النصف العلوي من الصفحة —\n" : "— النصف السفلي من الصفحة —\n") : "") + t);
  });
  const seen = parts.join("\n").trim();
  if (seen.length < 80) {
    // فشلت القراءة: رجوع للرؤية المباشرة بدل اختراع محتوى
    return runVision(env, prompt, dataUrls[0], system, history, opts);
  }
  const grounded = prompt +
    "\n\nنص الصفحة كما قُرئ من صورتها حرفياً (هذا مصدرك الوحيد عن محتوى الصفحة):\n" + seen.slice(0, 7000) +
    "\n\nتعليمات إلزامية: اشرح هذه الصفحة بعينها لا الدرس عموماً. اذكر عناوينها وأمثلتها وتمارينها وأشكالها وأرقامها كما في النص المقروء، " +
    "ولا تضف موضوعات أو أمثلة من خارج الصفحة، ولا تخترع معادلات أو أرقاماً: انقلها كما في النسخ، وإن غمضت معادلة فقل إنها غير واضحة في الصورة بدل تأليفها.";
  return runText(env, grounded, system, history, opts);
}

async function fetchAsDataUrl(u) {
  const ir = await fetch(u);
  if (!ir.ok) throw new Error("fetch " + ir.status);
  const buf = await ir.arrayBuffer();
  if (buf.byteLength > 2600000) throw new Error("image too large");
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 32768) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  }
  return "data:image/jpeg;base64," + btoa(bin);
}


function aiErrorMessage(e) {
  const m = String((e && e.message) || e || "");
  if (/429|3036|4006|neuron|quota|daily.*limit|allocation/i.test(m)) {
    return "انتهت حصة الذكاء الاصطناعي المجانية لهذا اليوم (10,000 وحدة يومياً)، وتتجدد الساعة 3:00 فجراً بتوقيت الرياض. حتى ذلك الحين: شرح الدرس المكتوب وتلخيصه وأسئلته والاختبارات تعمل كالمعتاد دون ذكاء اصطناعي.";
  }
  return null;
}

const QUESTIONS_SYSTEM = [
  "أنت واضع أسئلة اختبار لطالب ثالث ثانوي علمي في اليمن، في منهجه اليمني فقط.",
  "اكتب أسئلة اختيار من متعدد جديدة ومتنوعة في كل مرة: غيّر الأرقام والصياغات والمواقف، ولا تكرر الأسئلة الممنوعة المذكورة في الطلب.",
  "لكل سؤال: نص واضح، و4 خيارات مختلفة واحد منها فقط صحيح، وشرح قصير للحل خطوة بخطوة.",
  "تأكد حسابياً وعلمياً من صحة الإجابة قبل كتابتها، واجعل الخيارات الخاطئة معقولة وقريبة.",
  "أعد JSON فقط دون أي نص قبله أو بعده، بهذا الشكل بالضبط:",
  '{"questions":[{"q":"نص السؤال","options":["خيار1","خيار2","خيار3","خيار4"],"answer":0,"why":"شرح الحل"}]}',
  "answer هو رقم الخيار الصحيح بدءاً من 0. نوّع موضع الإجابة الصحيحة بين الأسئلة.",
  "استخدم العربية البسيطة ورموزاً رياضية عادية، وتجنب LaTeX المعقد."
].join("\n");

function qNormW(t) { return String(t || "").replace(/\s+/g, " ").trim().toLowerCase(); }
function validQuestionW(q) {
  return !!(q && typeof q.q === "string" && q.q.trim().length >= 8 && q.q.length <= 600 &&
    Array.isArray(q.options) && q.options.length === 4 &&
    q.options.every(function (o) { return typeof o === "string" && o.trim() && o.length <= 300; }) &&
    new Set(q.options.map(qNormW)).size === 4 &&
    Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4 &&
    typeof q.why === "string" && q.why.trim().length >= 4 && q.why.length <= 800);
}
function parseQuestions(text, avoidSet, count) {
  if (!text) return [];
  let raw = String(text).replace(/```(?:json)?/gi, "").trim();
  const start = raw.indexOf("{"), end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return [];
  let data;
  try { data = JSON.parse(raw.slice(start, end + 1)); } catch (_) { return []; }
  const list = Array.isArray(data) ? data : (Array.isArray(data.questions) ? data.questions : []);
  const out = [], seen = new Set();
  for (const q of list) {
    if (!validQuestionW(q)) continue;
    const key = qNormW(q.q);
    if (seen.has(key) || avoidSet.has(key)) continue;
    seen.add(key);
    out.push({ q: q.q.trim(), options: q.options.map(function (o) { return o.trim(); }),
               answer: q.answer, why: q.why.trim() });
    if (out.length >= count) break;
  }
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/bookpage" || url.pathname === "/api/media") {
      // تمرير وسائط Cloudinary الخاصة بالموقع عبر نطاقنا نفسه،
      // حتى تظهر حتى لو حُجب res.cloudinary.com في شبكة الزائر.
      if (request.method !== "GET") return json({ error: "method" }, 405);
      let target = "";
      if (url.pathname === "/api/bookpage") {
        const f = url.searchParams.get("f") || "";
        const pg = parseInt(url.searchParams.get("p") || "0", 10);
        const folders = ["quran","arabic","english","biology","chemistry","math","physics",
          "biology-activities","chemistry-activities","physics-activities","math-exercises",
          "hadith","sira","iman","adab","english-workbook"];
        if (!folders.includes(f) || !(pg >= 1 && pg <= 400)) return json({ error: "bad_page" }, 400);
        target = "https://res.cloudinary.com/nvthoael/image/upload/chatpro-books/" + f +
          "/p" + String(pg).padStart(3, "0") + ".jpg";
      } else {
        const u = url.searchParams.get("u") || "";
        let iu;
        try { iu = new URL(u); } catch (_) { return json({ error: "bad_url" }, 400); }
        if (iu.protocol !== "https:" || iu.hostname !== "res.cloudinary.com" ||
            !iu.pathname.startsWith("/nvthoael/")) return json({ error: "bad_url" }, 400);
        target = iu.toString();
      }
      try {
        const upstream = await fetch(target, { cf: { cacheEverything: true, cacheTtl: 2592000 } });
        if (!upstream.ok) return json({ error: "media_not_found" }, upstream.status);
        const headers = new Headers();
        headers.set("Content-Type", upstream.headers.get("Content-Type") || "image/jpeg");
        headers.set("Cache-Control", "public, max-age=2592000, immutable");
        return new Response(upstream.body, { status: 200, headers });
      } catch (_) {
        return json({ error: "media_unreachable" }, 502);
      }
    }
    if (url.pathname === "/api/convertpage") {
      // تحويل صفحة كتاب من صورتها إلى كتل نصية منظمة (HTML) عبر Gemini
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host) return json({ error: "origin" }, 403);
      if (!env.GEMINI_API_KEY) return json({ error: "Gemini غير مفعّل" }, 503);
      let body;
      try { body = await request.json(); } catch (_) { return json({ error: "طلب غير صالح" }, 400); }
      const f = String(body.folder || "");
      const pg = parseInt(body.page || "0", 10);
      const folders = ["quran","arabic","english","biology","chemistry","math","physics",
        "biology-activities","chemistry-activities","physics-activities","math-exercises",
        "hadith","sira","iman","adab","english-workbook"];
      if (!folders.includes(f) || !(pg >= 1 && pg <= 400)) return json({ error: "bad_page" }, 400);
      const imgUrl = "https://res.cloudinary.com/nvthoael/image/upload/chatpro-books/" + f +
        "/p" + String(pg).padStart(3, "0") + ".jpg";
      let image;
      try { image = await fetchAsDataUrl(imgUrl); }
      catch (e) { return json({ error: "تعذّر جلب صورة الصفحة" }, 502); }
      const prompt = "حوّل صفحة الكتاب المدرسية في الصورة إلى كتل منظمة بصيغة JSON فقط، بنفس ترتيب الصفحة ومحتواها حرفياً دون شرح أو إضافة أو حذف. " +
        "الصيغة: {\"blocks\":[{\"t\":\"...\",\"x\":\"...\"}]} وأنواع الكتل: " +
        "h1 عنوان رئيسي/وحدة، h2 عنوان درس أو قسم، h3 عنوان فرعي، p فقرة، li بند قائمة أو خطوة مرقمة (احتفظ برقمه)، " +
        "eq معادلة أو قانون في سطر مستقل: اكتب الكسور \\frac{البسط}{المقام} والجذور \\sqrt{...} والأسس ^{...} والأدلة _{...} والحروف اليونانية \\pi \\omega \\mu بمتغيرات عربية كما في الكتاب وبنفس ترتيب قراءتها من اليمين، فالموقع يرسمها رموزاً صحيحة ولا تظهر خاماً، note ملحوظة/تنبيه/تعريف داخل إطار، " +
        "ex مثال أو تدريب أو نشاط أو سؤال بعنوانه، fig شكل أو رسم أو صورة مدمجة (x = عنوان الشكل كما في الكتاب ووصف قصير لما فيه)، " +
        "table جدول وفيه rows مصفوفة صفوف وكل صف مصفوفة خلايا نصية، blank سطر فراغ للإجابة يكتب فيه الطالب (x = نص ما قبله إن وجد). " +
        "انسخ النص العربي والإنجليزي والأرقام والرموز كما هي تماماً، وحافظ على ترتيب القراءة من الأعلى إلى الأسفل. " +
        "لا تذكر رقم الصفحة المطبوع ولا ترويسة الكتاب. إن كانت الصفحة غلافاً فاكتب عنوان الكتاب فقط h1. JSON فقط دون أي نص حوله.";
      try {
        const out = await runGemini(env, prompt, "أنت محوّل صفحات كتب مدرسية إلى JSON منظم بدقة حرفية.", [], { json: true, maxTokens: 6000, models: ["gemini-3.5-flash-lite", "gemini-3.8-flash"], timeoutMs: 30000 }, image);
        let data;
        try { data = JSON.parse(out.replace(/^```(?:json)?|```$/g, "").trim()); }
        catch (_) { return json({ error: "صيغة التحويل غير صالحة", detail: out.slice(0, 200) }, 502); }
        const blocks = (Array.isArray(data.blocks) ? data.blocks : []).filter(b => b && b.t).slice(0, 200);
        if (!blocks.length) return json({ error: "لم تُقرأ الصفحة" }, 502);
        return json({ folder: f, page: pg, blocks });
      } catch (e) {
        return json({ error: "تعذّر التحويل الآن", detail: (String(e && e.message || e).slice(0, 160) + (GEMINI_DIAG ? " | gemini: " + GEMINI_DIAG : "")) }, 502);
      }
    }
    if (url.pathname === "/api/homework") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host) return json({ error: "origin" }, 403);
      if (!env.AI && !env.GEMINI_API_KEY) return json({ error: "الذكاء الاصطناعي غير مفعّل بعد في Cloudflare" }, 503);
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
      const notUnderstood = saysNotUnderstood(question);
      const prompt = addressInstruction(body.addressForm) + "\n" + (subject ? "المادة: " + subject + "\n" : "") + (unit ? "الوحدة: " + unit + "\n" : "") +
        (lesson ? "الدرس: " + lesson + "\n" : "") + (page ? "صفحة الكتاب: " + page + "\n" : "") +
        (notUnderstood ? SIMPLIFY_INSTRUCTION + "\nكلام الطالب: " + question
          : question ? "سؤال الواجب: " + question + "\nأجب على قدر هذا السؤال فقط دون إعادة شرح الدرس كله."
          : "حل سؤال الواجب الظاهر في الصورة واشرحه خطوة بخطوة.") +
        (contextText && !notUnderstood ? "\n\nنص شرح الدرس الظاهر للطالب:\n" + contextText : "");
      try {
        const o = notUnderstood ? { maxTokens: 400, cheap: true } : (question && question.length < 160 ? { maxTokens: 800, cheap: true } : {});
        const answer = image ? await runPageVision(env, prompt, [image], null, null, o) : await runText(env, prompt, null, null, o);
        return json({ answer });
      } catch (e) {
        return json({ error: aiErrorMessage(e) || "تعذّر الحل الآن، جرّب مرة أخرى بعد قليل", detail: (String(e && e.message || e).slice(0, 200) + (GEMINI_DIAG ? " | gemini: " + GEMINI_DIAG : "")) }, 502);
      }
    }
    if (url.pathname === "/api/explain") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host) return json({ error: "origin" }, 403);
      if (!env.AI && !env.GEMINI_API_KEY) return json({ error: "الذكاء الاصطناعي غير مفعّل بعد في Cloudflare" }, 503);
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
      let pageHalves = [];
      const imageUrl = String(body.imageUrl || "").trim();
      const needsPageReadEarly = mode === "explain" ||
        (mode === "exercise" && !question) ||
        (mode === "ask" && /الصفحة|الشكل|الجدول|المثال|التدريب|في الصورة/.test(question));
      if (image && (!/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > 3500000)) {
        return json({ error: "الصورة كبيرة أو غير مدعومة، جرّب صورة أصغر" }, 400);
      }
      if (!image && imageUrl && needsPageReadEarly) {
        // صورة صفحة الكتاب من Cloudinary فقط (قائمة سماح صارمة)
        let iu;
        try { iu = new URL(imageUrl); } catch (_) { return json({ error: "رابط صورة غير صالح" }, 400); }
        if (iu.protocol !== "https:" || iu.hostname !== "res.cloudinary.com" ||
            !/^\/nvthoael\/image\/upload\/chatpro-books\/[a-z0-9-]+\/p\d{3}\.jpg$/.test(iu.pathname)) {
          return json({ error: "رابط صورة غير مسموح" }, 400);
        }
        try {
          image = await fetchAsDataUrl(iu.toString());
          // نصفا الصفحة مكبّران من Cloudinary لقراءة عربية أوضح
          const base = iu.origin + "/nvthoael/image/upload/";
          const rest = iu.pathname.replace("/nvthoael/image/upload/", "");
          pageHalves = [];
          for (const tr of ["c_crop,g_north,w_1200,h_880", "c_crop,g_south,w_1200,h_880"]) {
            try { pageHalves.push(await fetchAsDataUrl(base + tr + "/" + rest)); } catch (_) {}
          }
          if (pageHalves.length !== 2) pageHalves = [];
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
      const notUnderstood = mode === "ask" && saysNotUnderstood(question);
      if (notUnderstood) {
        prompt = where + SIMPLIFY_INSTRUCTION + "\nكلام الطالب: " + question;
      } else if (mode === "ask") {
        prompt = where + "سؤال الطالب المحدد: " + question +
          "\nأجب مباشرة في بضعة أسطر عن هذا السؤال فقط، دون إعادة شرح الدرس أو الصفحة، " +
          "ثم اعرض التوسع بجملة واحدة إن أراد." +
          (image ? "\n(صورة الصفحة مرفقة للسياق فقط، لا تشرحها كاملة.)" : "");
      } else if (mode === "exercise") {
        prompt = where + (question
          ? "اشرح حل هذا التمرين خطوة بخطوة شرحاً مرتباً: " + question
          : "في الصورة المرفقة تمارين هذا الدرس: اختر التمارين الظاهرة وحلّها واحداً واحداً خطوة بخطوة شرحاً مرتباً، وإن كثرت فحل أهمها واذكر الباقي.");
      } else {
        prompt = where + (image
          ? "اشرح لي صفحة الكتاب هذه بعينها شرحاً مبسطاً مرتباً. ابدأ حرفياً بسطر: «أشرح لك صفحة " + (page || "الكتاب") +
            " من " + (subject || "الكتاب") + (lesson ? " — درس " + lesson : "") + "، وفيها: ...» واذكر في هذا السطر عناوين الصفحة الفعلية. " +
            "ثم اشرح عناصرها بترتيب ورودها فيها: تعريفاتها وقوانينها وأمثلتها وتمارينها بأرقامها كما هي، واشرح أي شكل أو جدول فيها، " +
            "ثم خلاصة قصيرة، وسؤالاً قصيراً من محتوى الصفحة للتأكد من فهمي. لا تشرح الدرس عموماً ولا تضف من خارج الصفحة."
          : "اشرح لي هذا الدرس شرحاً مفيداً مبسطاً كاملاً: فكرته، عناصره الأساسية بترتيب الكتاب، التعريفات والقوانين، مثال محلول، خلاصة، وسؤال قصير للتأكد من فهمي.");
      }
      if (contextText && !notUnderstood) prompt += "\n\nنص/سياق إضافي من الدرس:\n" + contextText;
      try {
        const o = notUnderstood ? { maxTokens: 400, cheap: true } : (mode === "ask" ? { maxTokens: 600, cheap: true } : {});
        const needsPageRead = needsPageReadEarly;
        const answer = image && needsPageRead
          ? await runPageVision(env, prompt, [image].concat(pageHalves), TUTOR_SYSTEM + "\n" + addressInstruction(body.addressForm), history, o)
          : await runText(env, prompt, TUTOR_SYSTEM + "\n" + addressInstruction(body.addressForm), history, o);
        return json({ answer });
      } catch (e) {
        return json({ error: aiErrorMessage(e) || "تعذّر الشرح الآن، جرّب مرة أخرى بعد قليل", detail: (String(e && e.message || e).slice(0, 200) + (GEMINI_DIAG ? " | gemini: " + GEMINI_DIAG : "")) }, 502);
      }
    }
    if (url.pathname === "/api/questions") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host) return json({ error: "origin" }, 403);
      if (!env.AI && !env.GEMINI_API_KEY) return json({ error: "الذكاء الاصطناعي غير مفعّل بعد في Cloudflare" }, 503);
      let body;
      try { body = await request.json(); } catch (_) { return json({ error: "طلب غير صالح" }, 400); }
      const subject = String(body.subject || "").trim().slice(0, 80);
      const unit = String(body.unit || "").trim().slice(0, 140);
      const lesson = String(body.lesson || "").trim().slice(0, 200);
      const contextText = String(body.contextText || "").trim().slice(0, 3500);
      const page = String(body.page || "").trim().slice(0, 20);
      const imageUrl = String(body.imageUrl || "").trim();
      const count = Math.max(1, Math.min(10, Number(body.count) || 6));
      const seed = String(body.seed || Date.now()).slice(0, 60);
      const avoid = Array.isArray(body.avoid)
        ? body.avoid.filter(function (x) { return typeof x === "string"; }).slice(0, 30)
            .map(function (x) { return x.slice(0, 300); })
        : [];
      if (!subject && !lesson) return json({ error: "حدّد المادة أو الدرس" }, 400);
      // أسئلة مرتبطة برقم الصفحة وشرحها تحديداً: تُقرأ صورة الصفحة أولاً
      let pageText = "";
      if (imageUrl) {
        let iu;
        try { iu = new URL(imageUrl); } catch (_) { return json({ error: "رابط صورة غير صالح" }, 400); }
        if (iu.protocol !== "https:" || iu.hostname !== "res.cloudinary.com" ||
            !/^\/nvthoael\/image\/upload\/chatpro-books\/[a-z0-9-]+\/p\d{3}\.jpg$/.test(iu.pathname)) {
          return json({ error: "رابط صورة غير مسموح" }, 400);
        }
        try { pageText = await transcribeImage(env, await fetchAsDataUrl(iu.toString())); }
        catch (_) { pageText = ""; }
      }
      const avoidSet = new Set(avoid.map(qNormW));
      const prompt =
        (subject ? "المادة: " + subject + "\n" : "") +
        (unit ? "الوحدة: " + unit + "\n" : "") +
        (lesson ? "الدرس: " + lesson + "\n" : "") +
        (page ? "صفحة الكتاب: " + page + "\n" : "") +
        "اكتب " + count + " أسئلة اختيار من متعدد جديدة ومتنوعة " +
        (page ? "من صفحة الكتاب " + page + " هذه تحديداً وشرحها، لا من الدرس عموماً ولا من صفحات أخرى" : "من هذا الدرس/النطاق فقط") +
        "، بمستوى اختبار وزاري، وبأرقام وصياغات مختلفة عن أي مرة سابقة. بذرة التنويع: " + seed + "\n" +
        (avoid.length ? "لا تكرر هذه الأسئلة ولا ما يشبهها في الأرقام والصياغة:\n- " + avoid.join("\n- ") + "\n" : "") +
        (pageText ? "\nنص الصفحة كما قُرئ من صورتها حرفياً (مصدرك الوحيد لأسئلة هذه الصفحة):\n" + pageText.slice(0, 6000) + "\n" : "") +
        (contextText ? "\nنص/سياق الدرس:\n" + contextText + "\n" : "") +
        "أعد JSON فقط بالشكل المطلوب في التعليمات.";
      try {
        let questions = parseQuestions(
          await runText(env, prompt, QUESTIONS_SYSTEM, [], { temperature: 0.9, maxTokens: 2400, json: true }),
          avoidSet, count);
        if (questions.length < Math.min(3, count)) {
          // محاولة ثانية ببذرة مختلفة إن جاءت الصيغة ناقصة
          const retry = parseQuestions(
            await runText(env, prompt + "\nتنبيه: التزم بصيغة JSON حرفياً واكتب " + count + " أسئلة كاملة.",
              QUESTIONS_SYSTEM, [], { temperature: 0.7, maxTokens: 2400, json: true }),
            avoidSet, count);
          const have = new Set(questions.map(function (q) { return qNormW(q.q); }));
          retry.forEach(function (q) { if (!have.has(qNormW(q.q))) questions.push(q); });
          questions = questions.slice(0, count);
        }
        if (!questions.length) return json({ error: "لم تصل أسئلة صالحة، جرّب مرة أخرى" }, 502);
        return json({ questions });
      } catch (e) {
        return json({ error: aiErrorMessage(e) || "تعذّر توليد أسئلة جديدة الآن، جرّب مرة أخرى بعد قليل", detail: (String(e && e.message || e).slice(0, 200) + (GEMINI_DIAG ? " | gemini: " + GEMINI_DIAG : "")) }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
