import { connect } from "cloudflare:sockets";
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
  if (form === "sweet")
    return "خاطب الطالبة فاطمة (دلعها فطومة) بصيغة المؤنث دائماً وبكلمات لطيفة مخصصة لها وحدها: يا فطومة، يا حبيبتي، يا قلبي، يا بطلة، يا شطورة، أحسنتِ يا فطومة، انتبهي، جرّبي، هل فهمتِ يا قلبي؟ نوّع بين هذه المصطلحات اللطيفة باعتدال دون مبالغة أو تكرار في كل سطر، ولا تخاطبها بصيغة المذكر أبداً.";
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


/* ===== Gemini أولاً إن وُجدت أسراره في Cloudflare، وWorkers AI احتياط =====
   GEMINI_API_KEY الأساسي، وGEMINI_API_KEY_2 وGEMINI_API_KEY_3 احتياطيان
   من حسابات Google الأخرى التي يملكها صاحب الموقع، يُجرَّبان عند نفاد حصة
   السابق أو رفضه. المفاتيح أسرار في إعدادات الـWorker فقط، لا تظهر في
   الكود ولا تصل المتصفح ولا تُسجَّل في التشخيص. */
let GEMINI_DIAG = "";
function geminiKeys(env) {
  return [env.GEMINI_API_KEY, env.GEMINI_API_KEY_2, env.GEMINI_API_KEY_3]
    .map(function (k) { return k ? String(k).trim() : ""; })
    .filter(Boolean);
}
function hasGemini(env) { return geminiKeys(env).length > 0; }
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
  const keys = geminiKeys(env);
  if (!keys.length) throw new Error("gemini not configured");
  for (let ki = 0; ki < keys.length; ki++) {
   for (const model of (opts.models || ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash-lite"])) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(function () { ctl.abort(); }, opts.timeoutMs || 45000);
      let r;
      try {
        r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": keys[ki] },
          body: JSON.stringify(body),
          signal: ctl.signal
        });
      } finally { clearTimeout(timer); }
      if (!r.ok) { let eb = ""; try { eb = (await r.text()).slice(0, 300); } catch (_) {}
        GEMINI_DIAG = "key" + (ki + 1) + " " + model + " HTTP " + r.status + " " + eb.replace(/AIza[0-9A-Za-z_-]+|AQ\.[0-9A-Za-z_.-]+/g, "[key]");
        lastErr = new Error("gemini " + r.status);
        // نفاد الحصة أو مفتاح مرفوض: انتقل للمفتاح الاحتياطي التالي مباشرة
        if (r.status === 429 || r.status === 401 || r.status === 403) break;
        continue; }
      const data = await r.json();
      const cand = data && data.candidates && data.candidates[0];
      const text = cand && cand.content && Array.isArray(cand.content.parts)
        ? cand.content.parts.map(function (x) { return x.text || ""; }).join("").trim() : "";
      if (text) return text;
      GEMINI_DIAG = "key" + (ki + 1) + " " + model + " empty finish=" + (cand && cand.finishReason || "?"); lastErr = new Error("gemini empty");
    } catch (e) { GEMINI_DIAG = "key" + (ki + 1) + " " + model + " fetch " + String(e && e.message || e).slice(0,200); lastErr = e; }
   }
  }
  throw lastErr || new Error("gemini failed");
}

async function runText(env, prompt, system, history, opts) {
  opts = opts || {};
  const models = opts.cheap
    ? ["@cf/meta/llama-3.1-8b-instruct-fp8-fast", "@cf/mistralai/mistral-small-3.1-24b-instruct"]
    : ["@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.1-8b-instruct-fp8-fast"];
  if (hasGemini(env)) {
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
  if (hasGemini(env)) {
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
  if (hasGemini(env)) {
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


/* ===== نص الصفحة المستخرج مرة واحدة ثم يُعاد استخدامه =====
   اقتراح صاحب الموقع: صورة الصفحة تُقرأ OCR مرة واحدة، يُحفظ نصها
   في كاش Cloudflare لكل كتاب/صفحة، ثم الشرح والتلخيص والأسئلة
   والمتابعات تعمل من النص المحفوظ دون إعادة قراءة الصورة كل مرة،
   توفيراً لحصة الذكاء. ويُعاد النص للمتصفح ليحفظه على الجهاز أيضاً. */
let LAST_PAGE_TEXT = "";
let LAST_OCR_CACHED = false;
function ocrCacheRequest(imageUrl) {
  try {
    const iu = new URL(imageUrl);
    return new Request("https://chatpro-ocr-cache.invalid" + iu.pathname);
  } catch (_) { return null; }
}
async function getCachedPageText(imageUrl) {
  const req = ocrCacheRequest(imageUrl);
  if (!req || typeof caches === "undefined") return "";
  try {
    const hit = await caches.default.match(req);
    if (hit) { const t = await hit.text(); if (t && t.length >= 80) return t; }
  } catch (_) {}
  return "";
}
async function putCachedPageText(imageUrl, text) {
  const req = ocrCacheRequest(imageUrl);
  if (!req || !text || text.length < 80 || typeof caches === "undefined") return;
  try {
    await caches.default.put(req, new Response(text, {
      headers: { "Content-Type": "text/plain; charset=utf-8",
                 "Cache-Control": "public, max-age=31536000, immutable" }
    }));
  } catch (_) {}
}
async function ocrDataUrls(env, dataUrls) {
  let texts = [await transcribeImage(env, dataUrls[0])];
  const firstArabic = (texts[0].match(/[\u0600-\u06FF]/g) || []).length;
  if (dataUrls.length > 1 && firstArabic < 160) {
    texts = await Promise.all(dataUrls.slice(1).map(function (u) { return transcribeImage(env, u); }));
  }
  const parts = [];
  texts.forEach(function (t, i) {
    if (t) parts.push((texts.length > 1 ? (i === 0 ? "— النصف العلوي من الصفحة —\n" : "— النصف السفلي من الصفحة —\n") : "") + t);
  });
  return parts.join("\n").trim();
}
function groundedPrompt(prompt, seen) {
  return prompt +
    "\n\nنص الصفحة كما قُرئ من صورتها حرفياً (هذا مصدرك الوحيد عن محتوى الصفحة):\n" + seen.slice(0, 7000) +
    "\n\nتعليمات إلزامية: اشرح هذه الصفحة بعينها لا الدرس عموماً. اذكر عناوينها وأمثلتها وتمارينها وأشكالها وأرقامها كما في النص المقروء، " +
    "ولا تضف موضوعات أو أمثلة من خارج الصفحة، ولا تخترع معادلات أو أرقاماً: انقلها كما في النسخ، وإن غمضت معادلة فقل إنها غير واضحة في الصورة بدل تأليفها.";
}

async function runPageVision(env, prompt, dataUrls, system, history, opts, imageUrl) {
  opts = opts || {};
  LAST_PAGE_TEXT = ""; LAST_OCR_CACHED = false;
  // نص محفوظ من قراءة سابقة؟ لا إعادة OCR أبداً
  if (imageUrl) {
    const cached = await getCachedPageText(imageUrl);
    if (cached) {
      LAST_PAGE_TEXT = cached; LAST_OCR_CACHED = true;
      return runText(env, groundedPrompt(prompt, cached), system, history, opts);
    }
  }
  const seen = await ocrDataUrls(env, dataUrls);
  if (seen.length < 80) {
    // فشلت القراءة: رجوع للرؤية المباشرة بدل اختراع محتوى
    return runVision(env, prompt, dataUrls[0], system, history, opts);
  }
  LAST_PAGE_TEXT = seen;
  if (imageUrl) await putCachedPageText(imageUrl, seen);
  return runText(env, groundedPrompt(prompt, seen), system, history, opts);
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

/* ===== إشعارات مجانية: تيليجرام + إشعارات الموقع (Web Push) =====
   الأسرار في Cloudflare فقط: TELEGRAM_BOT_TOKEN و VAPID_PRIVATE_KEY.
   الاشتراكات ومعرّف محادثة تيليجرام محفوظة مشفّرة في app_settings
   (مفتاح التشفير مشتق من السر نفسه، فلا تُقرأ من قاعدة البيانات). */
const SB_URL = "https://zyhpnzexntvtaltwxxnv.supabase.co";
const SB_KEY = "sb_publishable_8ViCn7uSIIiHReVbXALxGw_M11RLI2Q";
const NOTIFY_MEM = new Map();

function b64uEncode(buf) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64uDecode(str) {
  str = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
  while (str.length % 4) str += "=";
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function aesKeyFromSecret(secret) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("chatpro-notify:" + secret));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function encryptJSON(secret, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await aesKeyFromSecret(secret);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key,
    new TextEncoder().encode(JSON.stringify(obj)));
  return { iv: b64uEncode(iv), ct: b64uEncode(ct) };
}
async function decryptJSON(secret, box) {
  if (!secret || !box || !box.iv || !box.ct) return null;
  try {
    const key = await aesKeyFromSecret(secret);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64uDecode(box.iv) }, key, b64uDecode(box.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch (_) { return null; }
}
async function sbGetSetting(keyName) {
  try {
    const r = await fetch(SB_URL + "/rest/v1/app_settings?select=value&key=eq." + encodeURIComponent(keyName),
      { headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY } });
    if (!r.ok) return null;
    const rows = await r.json();
    return rows && rows[0] ? rows[0].value : null;
  } catch (_) { return null; }
}
async function sbUpsertSetting(jwt, keyName, value) {
  const r = await fetch(SB_URL + "/rest/v1/app_settings", {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: "Bearer " + jwt,
      "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ key: keyName, value })
  });
  return r.ok;
}
function requestToken(request, body) {
  const h = request.headers.get("Authorization") || "";
  const bearer = h.replace(/^Bearer\s+/i, "").trim();
  return bearer || String((body && body.token) || "");
}
let JWKS_CACHE = null;
async function jwksKeys() {
  if (JWKS_CACHE && Date.now() - JWKS_CACHE.at < 3600000) return JWKS_CACHE.keys;
  const r = await fetch(SB_URL + "/auth/v1/.well-known/jwks.json");
  if (!r.ok) throw new Error("jwks_" + r.status);
  const d = await r.json();
  JWKS_CACHE = { at: Date.now(), keys: (d && d.keys) || [] };
  return JWKS_CACHE.keys;
}
function decodeJwtPart(part) {
  return JSON.parse(new TextDecoder().decode(b64uDecode(part)));
}
/* تحقق قوي من جلسة Supabase داخل الخادم نفسه:
   فكّ الرمز + فحص الانتهاء والمُصدِر والجمهور + التحقق من توقيع ES256
   بمفاتيح JWKS العامة، ثم جلب الدور من profiles بمعرّف sub.
   لا نعتمد على /auth/v1/user وحده (قد يرفض رمزاً سليماً من تطبيق مثبت)،
   ونرجع رمز تشخيص واضحاً بدل «غير مصرّح» الصامتة. */
async function verifyUser(env, jwt) {
  if (!jwt || typeof jwt !== "string" || jwt.length < 20) return { errorCode: "no_token" };
  const parts = jwt.split(".");
  if (parts.length !== 3) return { errorCode: "bad_token" };
  let header, claims;
  try { header = decodeJwtPart(parts[0]); claims = decodeJwtPart(parts[1]); }
  catch (_) { return { errorCode: "bad_token" }; }
  const now = Math.floor(Date.now() / 1000);
  if (!claims.sub) return { errorCode: "no_subject" };
  if (claims.exp && claims.exp < now - 60) return { errorCode: "token_expired" };
  if (claims.iss && claims.iss !== SB_URL + "/auth/v1") return { errorCode: "bad_issuer" };
  if (claims.aud && claims.aud !== "authenticated") return { errorCode: "bad_audience" };
  let sigOk = false, sigWhy = "";
  try {
    const keys = await jwksKeys();
    const jwk = keys.find(k => !header.kid || k.kid === header.kid) || keys[0];
    if (!jwk) sigWhy = "no_jwks_key";
    else if (header.alg !== "ES256") sigWhy = "alg_" + (header.alg || "?");
    else {
      const key = await crypto.subtle.importKey("jwk",
        { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y },
        { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
      sigOk = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key,
        b64uDecode(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
      if (!sigOk) sigWhy = "bad_signature";
    }
  } catch (e) { sigWhy = "jwks_error"; }
  if (!sigOk) {
    // احتياط أخير: نقطة Supabase نفسها (رموز قديمة HS256 مثلاً)
    try {
      const r = await fetch(SB_URL + "/auth/v1/user",
        { headers: { apikey: SB_KEY, Authorization: "Bearer " + jwt } });
      if (!r.ok) return { errorCode: sigWhy || ("auth_http_" + r.status) };
      const user = await r.json();
      if (!user || user.id !== claims.sub) return { errorCode: "subject_mismatch" };
    } catch (_) { return { errorCode: sigWhy || "auth_unreachable" }; }
  }
  // الدور من profiles بمعرّف sub: بمفتاح الخدمة إن أُضيف في Cloudflare،
  // وإلا برمز المستخدم نفسه (سياسات RLS تسمح له بقراءة ملفه).
  const svc = env && (env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || env.SB_SERVICE_KEY);
  let profile = null, profileWhy = "";
  try {
    const pr = await fetch(SB_URL + "/rest/v1/profiles?select=id,display_name,role&id=eq." +
      encodeURIComponent(claims.sub),
      { headers: { apikey: svc || SB_KEY, Authorization: "Bearer " + (svc || jwt) } });
    if (pr.ok) { const rows = await pr.json(); profile = rows && rows[0] ? rows[0] : null; }
    else profileWhy = "profile_http_" + pr.status;
  } catch (_) { profileWhy = "profile_unreachable"; }
  return {
    user: { id: claims.sub, email: claims.email || "" },
    profile, profileWhy
  };
}
function riyadhTime() {
  try {
    return new Intl.DateTimeFormat("ar-SA", { timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit" }).format(new Date());
  } catch (_) { return ""; }
}
async function sendTelegram(env, text) {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, why: "no_token" };
  const row = await sbGetSetting("notify_telegram");
  const data = row ? await decryptJSON(env.TELEGRAM_BOT_TOKEN, row.box) : null;
  const chatId = data && data.chat_id;
  if (!chatId) return { ok: false, why: "no_chat_id" };
  try {
    const r = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text })
    });
    return { ok: r.ok, why: r.ok ? "" : "telegram_" + r.status };
  } catch (_) { return { ok: false, why: "telegram_unreachable" }; }
}
async function hkdf(salt, ikm, info, length) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8);
  return new Uint8Array(bits);
}
async function sendWebPush(env, title, bodyText, givenSubs, givenUrl) {
  if (!env.VAPID_PRIVATE_KEY) return { ok: false, why: "no_vapid" };
  const row = await sbGetSetting("notify_push");
  if (!row || !row.vapid_public) return { ok: false, why: "no_subscription" };
  const subs = givenSubs || await decryptJSON(env.VAPID_PRIVATE_KEY, row.box);
  if (!Array.isArray(subs) || !subs.length) return { ok: false, why: "no_subscription" };
  const pub = b64uDecode(row.vapid_public);
  if (pub.length !== 65) return { ok: false, why: "bad_vapid_public" };
  const vapidKey = await crypto.subtle.importKey("jwk", {
    kty: "EC", crv: "P-256",
    x: b64uEncode(pub.slice(1, 33)), y: b64uEncode(pub.slice(33, 65)),
    d: env.VAPID_PRIVATE_KEY
  }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const payload = new TextEncoder().encode(JSON.stringify(
    { title, body: bodyText, url: givenUrl || "https://yehya-chat.vercel.app/" }));
  let sent = 0, lastWhy = "";
  for (const sub of subs.slice(0, 5)) {
    try {
      const endpoint = new URL(sub.endpoint);
      const header = b64uEncode(new TextEncoder().encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
      const claims = b64uEncode(new TextEncoder().encode(JSON.stringify({
        aud: endpoint.origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600,
        sub: "mailto:admin@yehya-chat.vercel.app"
      })));
      const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, vapidKey,
        new TextEncoder().encode(header + "." + claims));
      const jwt = header + "." + claims + "." + b64uEncode(sig);
      // تشفير الحمولة aes128gcm (RFC 8291)
      const uaPub = b64uDecode(sub.keys.p256dh);
      const auth = b64uDecode(sub.keys.auth);
      const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
      const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
      const uaKey = await crypto.subtle.importKey("raw", uaPub,
        { name: "ECDH", namedCurve: "P-256" }, false, []);
      const ecdh = new Uint8Array(await crypto.subtle.deriveBits(
        { name: "ECDH", public: uaKey }, eph.privateKey, 256));
      const info = new Uint8Array(14 + 65 + 65);
      info.set(new TextEncoder().encode("WebPush: info\0"), 0);
      info.set(uaPub, 14); info.set(asPub, 14 + 65);
      const ikm = await hkdf(auth, ecdh, info, 32);
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const cek = await hkdf(salt, ikm, new TextEncoder().encode("Content-Encoding: aes128gcm\0"), 16);
      const nonce = await hkdf(salt, ikm, new TextEncoder().encode("Content-Encoding: nonce\0"), 12);
      const plain = new Uint8Array(payload.length + 1);
      plain.set(payload, 0); plain[payload.length] = 2;
      const aesKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
      const ct = new Uint8Array(await crypto.subtle.encrypt(
        { name: "AES-GCM", iv: nonce }, aesKey, plain));
      const head = new Uint8Array(16 + 4 + 1 + 65);
      head.set(salt, 0);
      new DataView(head.buffer).setUint32(16, 4096);
      head[20] = 65; head.set(asPub, 21);
      const record = new Uint8Array(head.length + ct.length);
      record.set(head, 0); record.set(ct, head.length);
      const r = await fetch(sub.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Encoding": "aes128gcm",
          "TTL": "86400", "Urgency": "high",
          "Authorization": "vapid t=" + jwt + ", k=" + row.vapid_public
        },
        body: record
      });
      if (r.ok || r.status === 201) sent++;
      else lastWhy = "push_" + r.status;
    } catch (e) { lastWhy = "push_error"; }
  }
  return { ok: sent > 0, sent, why: lastWhy };
}

async function cacheGetJSON(key){
  try{const r=await caches.default.match(new Request(key));return r?await r.json().catch(()=>null):null;}catch(_){return null;}
}
async function cachePutJSON(key,obj){
  try{await caches.default.put(new Request(key),new Response(JSON.stringify(obj),
    {headers:{"Content-Type":"application/json","Cache-Control":"public, max-age=31536000"}}));}catch(_){}
}
async function saveUserPushSub(env,uid,sub){
  if(!env.VAPID_PRIVATE_KEY)return false;
  const key="https://push-subs.invalid/"+uid;
  let subs=await decryptJSON(env.VAPID_PRIVATE_KEY,(await cacheGetJSON(key)||{}).box);
  if(!Array.isArray(subs))subs=[];
  subs=subs.filter(x=>x.endpoint!==sub.endpoint);
  subs.push({endpoint:sub.endpoint,keys:{p256dh:sub.keys.p256dh,auth:sub.keys.auth}});
  await cachePutJSON(key,{box:await encryptJSON(env.VAPID_PRIVATE_KEY,subs.slice(-5))});
  const idx=await cacheGetJSON("https://push-subs.invalid/_index")||[];
  if(!idx.includes(uid)){idx.push(uid);await cachePutJSON("https://push-subs.invalid/_index",idx.slice(-200));}
  return true;
}
async function userPushSubs(env,uid){
  const saved=await cacheGetJSON("https://push-subs.invalid/"+uid);
  const subs=saved?await decryptJSON(env.VAPID_PRIVATE_KEY,saved.box):null;
  return Array.isArray(subs)?subs:[];
}
const SECTION_NOTIFY={
  memories:{sec:"memories",icon:"📸",name:"الذكريات",item:"ذكرى جديدة"},
  story_chapters:{sec:"story",icon:"📖",name:"قصتنا",item:"فصل جديد"},
  special_dates:{sec:"special_dates",icon:"✨",name:"تواريخنا",item:"تاريخ جديد"},
  surprises:{sec:"surprise",icon:"🎁",name:"صندوق المفاجآت",item:"مفاجأة جديدة",lock:"reveal_at"},
  time_capsules:{sec:"time_capsule",icon:"⏳",name:"الكبسولة الزمنية",item:"كبسولة جديدة",lock:"unlock_at"},
  daily_messages:{sec:"daily",icon:"💌",name:"الرسالة اليومية",item:"رسالة يومية جديدة",lockDate:"scheduled_for"},
  future_goals:{sec:"future",icon:"🌟",name:"مستقبلنا",item:"هدف جديد"},
  shared_notes:{sec:"shared",icon:"📝",name:"المساحة المشتركة",item:"ملاحظة جديدة"},
  calendar_events:{sec:"calendar",icon:"📅",name:"التقويم",item:"موعد جديد"},
  guide_items:{sec:"guide",icon:"🧭",name:"الدليل",item:"بطاقة جديدة"},
  quick_links:{sec:"quick_links",icon:"🔗",name:"روابطي",item:"رابط جديد"}
};
async function notifyAdmin(env, title, bodyText) {
  const [tg, push] = await Promise.all([
    sendTelegram(env, title + "\n" + bodyText),
    sendWebPush(env, title, bodyText)
  ]);
  return { telegram: tg, push };
}


/* ===== دعوة إلى التطبيق بالبريد: المُرسل ChatPro نفسه =====
   للمدير فقط، مع حدّ معدل، والإرسال فوري عبر Gmail SMTP من الـWorker.
   الأسرار في Cloudflare فقط: GMAIL_USER و GMAIL_APP_PASSWORD (نفس قيم GitHub). */
const INVITE_MEM = new Map();
/* تتبّع الدعوات: سجلّ الإرسال في app_settings (invite_log) يكتبه المدير،
   وأحداث الفتح/الضغط تصل بلا تسجيل دخول فتُحفظ مؤقتاً في ذاكرة الـWorker
   وتُدمج وتُحفظ نهائياً عند فتح المدير للوحة. الإشعار فوري عند أول فتح/ضغط. */
const INVITE_EVENTS = new Map();
function inviteEvent(id){
  let e=INVITE_EVENTS.get(id);
  if(!e){ e={delivered_at:null,opened_at:null,opens:0,clicked_at:null,clicks:0,pixel_at:null,pixels:0}; INVITE_EVENTS.set(id,e); }
  return e;
}
/* وكلاء فحص/جلب آلي معروفون: لا تُحسب زيارتهم قراءة أبداً.
   ملاحظة: GoogleImageProxy ليس هنا لأنه يمرّر صور Gmail للإنسان أيضاً،
   فيُعامل بقاعدة التأكيد بالوقت/التكرار لا بالحظر. */
const INVITE_SCANNER_UA=/bot|crawl|spider|slurp|headless|phantom|python|curl|wget|go-http|java\/|okhttp|libwww|proofpoint|mimecast|barracuda|symantec|trendmicro|sophos|forcepoint|fireeye|facebookexternalhit|twitterbot|slackbot|telegrambot|whatsapp|discordbot|linkedinbot|applebot|bingpreview|microsoft office|outlook-ios|yahoo! slurp/i;
async function inviteLogItems(){
  const saved=await sbGetSetting("invite_log");
  return (saved&&Array.isArray(saved.items))?saved.items:[];
}
function mergeInviteEvents(items){
  for(const it of items){
    const e=INVITE_EVENTS.get(it.id); if(!e) continue;
    if(e.delivered_at&&(!it.delivered_at||e.delivered_at<it.delivered_at)) it.delivered_at=e.delivered_at;
    if(e.opened_at&&(!it.opened_at||e.opened_at<it.opened_at)) it.opened_at=e.opened_at;
    it.opens=Math.max(it.opens||0,e.opens||0);
    if(e.pixel_at&&(!it.pixel_at||e.pixel_at<it.pixel_at)) it.pixel_at=e.pixel_at;
    it.pixels=Math.max(it.pixels||0,e.pixels||0);
    if(e.clicked_at&&(!it.clicked_at||e.clicked_at<it.clicked_at)) it.clicked_at=e.clicked_at;
    it.clicks=Math.max(it.clicks||0,e.clicks||0);
  }
  for(const it of items){
    // دعوات سابقة سُجّل بكسلها ولم تُحسب قراءة بالقاعدة الصارمة القديمة
    if(!it.delivered_at&&(it.pixel_at||it.opened_at||it.clicked_at))
      it.delivered_at=it.pixel_at||it.opened_at||it.clicked_at;
    if(!it.opened_at&&it.pixel_at&&it.sent_at&&
       Date.parse(it.pixel_at)-Date.parse(it.sent_at)>=15000)
      it.opened_at=it.pixel_at;
  }
  return items;
}
async function inviteNotified(id,kind){
  // علامة دائمة في كاش Cloudflare حتى لا يتكرر الإشعار بين نسخ الـWorker
  try{
    const key=new Request("https://invite-notified.invalid/"+id+"/"+kind);
    if(await caches.default.match(key)) return true;
    await caches.default.put(key,new Response("1",{headers:{"Cache-Control":"public, max-age=31536000"}}));
    return false;
  }catch(_){ return false; }
}
async function loadInviteEvent(id){
  try{
    const r=await caches.default.match(new Request("https://invite-event.invalid/"+id));
    if(!r) return;
    const saved=await r.json().catch(()=>null); if(!saved) return;
    const e=inviteEvent(id);
    for(const k of ["delivered_at","opened_at","clicked_at","pixel_at"])
      if(saved[k]&&(!e[k]||saved[k]<e[k])) e[k]=saved[k];
    for(const k of ["opens","clicks","pixels"]) e[k]=Math.max(e[k]||0,saved[k]||0);
  }catch(_){}
}
async function saveInviteEvent(id){
  try{
    await caches.default.put(new Request("https://invite-event.invalid/"+id),
      new Response(JSON.stringify(inviteEvent(id)),
        {headers:{"Content-Type":"application/json","Cache-Control":"public, max-age=31536000"}}));
  }catch(_){}
}
async function recordInviteEvent(env,id,kind,ua){
  await loadInviteEvent(id);
  try{ await recordInviteEventInner(env,id,kind,ua); }
  finally{ await saveInviteEvent(id); }
}
async function recordInviteEventInner(env,id,kind,ua){
  const items=await inviteLogItems().catch(()=>[]);
  const it=items.find(x=>x.id===id);
  if(!it) return; // معرّف غير مسجل (تجريبي/عام): يُتجاهل تماماً بلا إشعار
  const e=inviteEvent(id), now=new Date(), nowIso=now.toISOString();
  const sentMs=it.sent_at?Date.parse(it.sent_at):0;
  if(kind==="open"){
    // بكسل الفتح وحده لا يعني قراءة: خوادم البريد تفحص الصور وتجلبها
    // قبل وصول الرسالة لصاحبها أصلاً. لا إشعار ولا «قُرئت» إلا بتأكيد:
    // فتح ثانٍ بعد 45 ثانية على الأقل من الأول، أو فتح أول بعد 3 دقائق
    // من الإرسال. والفحص الآلي المعروف يُتجاهل كلياً.
    if(ua&&INVITE_SCANNER_UA.test(ua)) return;
    const firstPixel=e.pixel_at||it.pixel_at||null;
    if(!firstPixel){ e.pixel_at=nowIso; }
    if(!e.delivered_at) e.delivered_at=it.delivered_at||firstPixel||nowIso;
    e.pixels=Math.max(e.pixels||0,it.pixels||0)+1;
    const who0=(it.name?it.name+" ":"")+"<"+it.to+">";
    if(!firstPixel && !(await inviteNotified(id,"delivered"))){
      try{ await notifyAdmin(env,"📩 وصلت الرسالة",
        "وصلت دعوة ChatPro إلى بريد "+who0+" — "+riyadhTime()+" بتوقيت الرياض."); }catch(_){}
    }
    // تأكيد عملي: بكسل بعد 15 ثانية من الإرسال = قراءة (فحص الخوادم
    // يحدث عادة في الثواني الأولى)، أو بكسل ثانٍ بعد 5 ثوانٍ من الأول.
    // القاعدة القديمة (45 ثانية/3 دقائق) لم تتفعّل أبداً لأن وكلاء
    // صور Gmail/Apple يخزّنون البكسل فلا يصل فتح ثانٍ أصلاً.
    const confirmed=!!(e.opened_at||it.opened_at||it.clicked_at)
      || (firstPixel&&now-Date.parse(firstPixel)>=5000)
      || (sentMs&&now-sentMs>=15000);
    if(!confirmed) return; // بانتظار التأكيد: لا حالة قراءة ولا إشعار فتح
    const already=!!(e.opened_at||it.opened_at||it.clicked_at);
    if(!e.opened_at)e.opened_at=firstPixel||nowIso;
    e.opens=Math.max(e.opens||0,it.opens||0)+1;
    if(already) return;
    if(await inviteNotified(id,"open")) return;
    const who=(it.name?it.name+" ":"")+"<"+it.to+">";
    try{ await notifyAdmin(env,"👀 تم فتح الرسالة",
      "فتح "+who+" دعوة ChatPro — "+riyadhTime()+" بتوقيت الرياض."); }catch(_){}
    return;
  }
  // الضغط على الرابط تأكيد أقوى: يُشعر مرة واحدة فقط
  const already=!!(e.clicked_at||it.clicked_at);
  if(!e.clicked_at)e.clicked_at=nowIso;
  e.clicks=Math.max(e.clicks||0,it.clicks||0)+1;
  if(!e.delivered_at)e.delivered_at=it.delivered_at||nowIso;
  if(!e.opened_at)e.opened_at=nowIso;
  if(already||await inviteNotified(id,"click")) return;
  const who=(it.name?it.name+" ":"")+"<"+it.to+">";
  if(!(await inviteNotified(id,"delivered"))){
    try{ await notifyAdmin(env,"📩 وصلت الرسالة","وصلت دعوة ChatPro إلى بريد "+who+" — "+riyadhTime()+" بتوقيت الرياض."); }catch(_){}
  }
  if(!(await inviteNotified(id,"open"))){
    try{ await notifyAdmin(env,"👀 تم فتح الرسالة","فتح "+who+" دعوة ChatPro — "+riyadhTime()+" بتوقيت الرياض."); }catch(_){}
  }
  try{ await notifyAdmin(env,"🌐 دخل المدعو من رابط الدعوة",
    "ضغط رابط الدعوة ودخل "+who+" — "+riyadhTime()+" بتوقيت الرياض."); }catch(_){}
}
function escHtmlW(x){return String(x==null?"":x).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function b64Utf8(x){const b=new TextEncoder().encode(x);let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(s);}
function mimeWord(x){return "=?UTF-8?B?"+b64Utf8(x)+"?=";}

/* ردود الدعوات: المدعو يرد على إيميل الدعوة فيصل بريد التطبيق،
   ونقرأه هنا عبر IMAP ونحفظه في صندوق داخل التطبيق للمدير. */
function decodeMimeWords(x){
  return String(x||"").replace(/=\?([^?]+)\?([bqBQ])\?([^?]*)\?=/g,function(_,cs,enc,data){
    try{
      let bytes;
      if(enc.toLowerCase()==="b"){ const bin=atob(data); bytes=Uint8Array.from(bin,c=>c.charCodeAt(0)); }
      else { const t=data.replace(/_/g," ").replace(/=([0-9A-Fa-f]{2})/g,(m,h)=>String.fromCharCode(parseInt(h,16)));
             bytes=Uint8Array.from(t,c=>c.charCodeAt(0)&255); }
      return new TextDecoder(cs||"utf-8").decode(bytes);
    }catch(_){ return data; }
  });
}
function cleanReplyText(raw){
  let t=String(raw||"");
  const lit=t.match(/BODY\[TEXT\][^\r\n]*\{(\d+)\}\r\n/);
  if(lit) t=t.slice(lit.index+lit[0].length, lit.index+lit[0].length+Number(lit[1]));
  t=t.split(/\r?\n/).filter(x=>!/^\* |^f\d+ |ENVELOPE|BODY\[|FLAGS|INTERNALDATE|RFC822|UID \d/.test(x)).join("\n");
  // فك ترميز quoted-printable / base64 إن وجد
  if(/Content-Transfer-Encoding:\s*quoted-printable/i.test(t) || /=[0-9A-F]{2}/.test(t)){
    t=t.replace(/=\r?\n/g,"").replace(/=([0-9A-Fa-f]{2})/g,(m,h)=>String.fromCharCode(parseInt(h,16)));
    try{ t=new TextDecoder("utf-8").decode(Uint8Array.from(t,c=>c.charCodeAt(0)&255)); }catch(_){}
  }
  t=t.replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&");
  const lines=t.split(/\r?\n/).map(x=>x.trim()).filter(x=>
    x && !x.startsWith(">") && !/^(On .+ wrote:|في .+ كتب|From:|To:|Subject:|Content-|MIME|--|أُرسلت تلقائياً|رابط الموقع|زيارة موقعنا|دعوة للانضمام|وصلتك دعوة خاصة|يسعدنا دعوتك|مرحباً)/.test(x));
  return lines.join("\n").slice(0,1000);
}
async function fetchInviteReplies(env){
  const user=String(env.GMAIL_USER||"").trim(), pass=String(env.GMAIL_APP_PASSWORD||"").replace(/\s+/g,"");
  if(!user||!pass) return {ok:false,why:"no_gmail_secrets"};
  const socket=connect({hostname:"imap.gmail.com",port:993},{secureTransport:"on",allowHalfOpen:false});
  const writer=socket.writable.getWriter(), reader=socket.readable.getReader();
  const dec=new TextDecoder(); let buf="";
  async function until(tag){
    while(true){
      const idx=buf.indexOf("\r\n"+tag+" ");
      if(idx>=0){ const out=buf.slice(0,idx); buf=buf.slice(idx+2); 
        const lineEnd=buf.indexOf("\r\n"); buf=lineEnd>=0?buf.slice(lineEnd+2):""; return out; }
      const r=await reader.read(); if(r.done) throw new Error("imap closed");
      buf+=dec.decode(r.value,{stream:true});
    }
  }
  async function cmd(tag,line){ await writer.write(new TextEncoder().encode(tag+" "+line+"\r\n")); return until(tag); }
  try{
    { const r=await reader.read(); if(r.value) buf+=dec.decode(r.value,{stream:true});
      const i=buf.indexOf("\r\n"); buf=i>=0?buf.slice(i+2):""; }
    await cmd("a1",'LOGIN "'+user.replace(/"/g,"")+'" "'+pass.replace(/"/g,"")+'"');
    await cmd("a2","SELECT INBOX");
    const search=await cmd("a3",'UID SEARCH SUBJECT "ChatPro"');
    const ids=(search.match(/\* SEARCH([\d ]*)/)||[])[1].trim().split(/\s+/).filter(Boolean).slice(-20);
    const items=[];
    for(const uid of ids){
      const raw=await cmd("f"+uid,"UID FETCH "+uid+" (ENVELOPE BODY.PEEK[TEXT]<0.6000>)");
      const fromM=raw.match(/\(\("([^"]*)" NIL "([^"]*)" "([^"]*)"\)\)/);
      const from=fromM?decodeMimeWords(fromM[1])+" <"+fromM[2]+"@"+fromM[3]+">":"";
      if(from.toLowerCase().includes(user.toLowerCase())) continue; // رسائلنا نحن
      const subjM=raw.match(/"((?:[^"\\]|\\.)*)" \(\(/);
      const dateM=raw.match(/\("([^"]+)" "/);
      items.push({id:"uid"+uid,from:from.slice(0,120),
        subject:decodeMimeWords(subjM?subjM[1]:"رد على الدعوة").slice(0,160),
        date:dateM?dateM[1]:"",text:cleanReplyText(raw)});
    }
    await cmd("a9","LOGOUT").catch(()=>{});
    return {ok:true,items:items.reverse()};
  } finally { try{await writer.close();}catch(_){} try{socket.close();}catch(_){} }
}

async function sendGmailInvite(env,to,name,msg,inviter,trackId){
  const user=String(env.GMAIL_USER||"").trim(), pass=String(env.GMAIL_APP_PASSWORD||"").replace(/\s+/g,"");
  if(!user||!pass) return {ok:false,why:"no_gmail_secrets"};
  const link="https://yehya-chat.vercel.app/";
  const goLink=trackId?("https://yehya-chat.vercel.app/api/invite-go?id="+trackId):link;
  const pixel=trackId?("https://yehya-chat.vercel.app/api/invite-open?id="+trackId):"";
  const greet=name?("مرحباً "+name+" 👋"):"مرحباً بك 👋";
  const subject="💌 دعوة للانضمام إلى ChatPro";
  const body="يسعدنا دعوتك للانضمام إلى ChatPro — Our World Together، حيث تجد تجربة جديدة وعالماً جديداً في مساعدتك الدراسية، مع كتبك ودروسك وأدوات ذكية ترافقك خطوة بخطوة نحو التفوق. أهلاً بك بيننا 💗";
  const custom=String(msg||"").trim();
  const text=greet+"\n\nوصلتك دعوة خاصة لاكتشاف عالم ChatPro الجديد ✨\n\n"
    +(custom?("💬 رسالة خاصة لك:\n"+custom+"\n\n"):"")+body+"\n\nزيارة موقعنا الآن:\n"+link+"\n\nأُرسلت تلقائياً من ChatPro 💗";
  const html='<div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; background:#faf7ff; padding:20px;">'
    +'<div style="max-width:560px; margin:0 auto; background:#fff; border-radius:16px; padding:24px; border:1px solid #ede9fe; text-align:center;">'
    +'<div style="font-size:42px; margin-bottom:8px;">💌</div>'
    +'<h2 style="color:#7c3aed; margin-top:0;">دعوة للانضمام بانتظارك!</h2>'
    +'<p style="color:#444; font-size:15px; line-height:1.7;">'+escHtmlW(greet)+'<br>وصلتك <strong>دعوة خاصة</strong> لاكتشاف عالم ChatPro الجديد ✨</p>'
    +(custom?('<div style="background:#f5f3ff; border:2px solid #ddd6fe; border-radius:14px; padding:16px; margin:16px 0;">'
      +'<div style="color:#7c3aed; font-weight:800; font-size:14px; margin-bottom:8px;">💬 رسالة خاصة لك</div>'
      +'<div style="color:#333; font-size:17px; font-weight:700; line-height:1.9; white-space:pre-wrap;">'+escHtmlW(custom)+'</div></div>'):"")
    +'<p style="color:#444; font-size:15px; line-height:1.7; white-space:pre-wrap;">'+escHtmlW(body)+'</p>'
    +'<p style="margin:22px 0;"><a href="'+goLink+'" style="display:inline-block; background:linear-gradient(90deg,#8b5cf6,#7c3aed); color:#fff; text-decoration:none; padding:14px 26px; border-radius:14px; font-weight:800; font-size:15px;">🌐 زيارة موقعنا الآن</a></p>'
    +'<p style="color:#6b7280; font-size:12px; margin-top:24px; word-break:break-all;">رابط الموقع: <a href="'+goLink+'" style="color:#7c3aed;">'+link+'</a></p>'
    +'<p style="color:#6b7280; font-size:11px; margin-top:8px;">أُرسلت تلقائياً من ChatPro 💗</p>'
    +(pixel?('<img src="'+pixel+'" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;opacity:0">'):"")
    +'</div></div>';
  const boundary="chatpro-"+Date.now().toString(36);
  const raw=["From: "+mimeWord("ChatPro")+" <"+user+">","To: <"+to+">","Reply-To: "+mimeWord("ChatPro")+" <"+user+">","Subject: "+mimeWord(subject),"MIME-Version: 1.0",'Content-Type: multipart/alternative; boundary="'+boundary+'"',"","--"+boundary,'Content-Type: text/plain; charset="UTF-8"',"Content-Transfer-Encoding: base64","",b64Utf8(text),"--"+boundary,'Content-Type: text/html; charset="UTF-8"',"Content-Transfer-Encoding: base64","",b64Utf8(html),"--"+boundary+"--",""].join("\r\n");
  const socket=connect({hostname:"smtp.gmail.com",port:465},{secureTransport:"on",allowHalfOpen:false});
  const writer=socket.writable.getWriter(), reader=socket.readable.getReader();
  const dec=new TextDecoder(); let buf="";
  async function readReply(){
    while(true){
      const lines=buf.split("\r\n");
      for(let i=0;i<lines.length-1;i++){ if(/^\d{3} /.test(lines[i])){ const code=+lines[i].slice(0,3); buf=lines.slice(i+1).join("\r\n"); return code; } }
      const r=await reader.read(); if(r.done) throw new Error("smtp_closed");
      buf+=dec.decode(r.value,{stream:true});
    }
  }
  async function cmd(line,expect){
    if(line!==null) await writer.write(new TextEncoder().encode(line+"\r\n"));
    const code=await readReply(); if(!expect.includes(code)) throw new Error("smtp_"+code); return code;
  }
  try{
    await cmd(null,[220]);
    await cmd("EHLO yehya-chat.vercel.app",[250]);
    await cmd("AUTH LOGIN",[334]);
    await cmd(btoa(user),[334]);
    await cmd(btoa(pass),[235]);
    await cmd("MAIL FROM:<"+user+">",[250]);
    await cmd("RCPT TO:<"+to+">",[250,251]);
    await cmd("DATA",[354]);
    await writer.write(new TextEncoder().encode(raw.replace(/\r\n\./g,"\r\n..")+"\r\n.\r\n"));
    const code=await readReply(); if(code!==250) throw new Error("smtp_"+code);
    try{ await cmd("QUIT",[221]); }catch(_){}
    return {ok:true};
  }catch(e){ return {ok:false,why:String(e&&e.message||e).slice(0,80)}; }
  finally{ try{writer.releaseLock();}catch(_){} try{await socket.close();}catch(_){} }
}

/* ===== سجل نشاط المالك فقط =====
   جلسات الدخول والأقسام والمدد، مشفّرة بسر خادمي قبل حفظها،
   ولا تُقرأ إلا لحساب المالك نفسه (لا لأي مدير آخر). */
const OWNER_ID = "069e6836-c0c7-40c9-a22f-81299ee92b10";
const ASSISTANT_ID = "62ffab46-079c-446f-936d-b5da3789e3b5"; // «يحيى — مساعدك»: لا إشعار بدخوله فقط
const ACTIVITY_KEY = "sys_metrics";
const ACTIVITY_CACHE = "https://sys-metrics.invalid/v1";
function activitySecret(env) { return env.TELEGRAM_BOT_TOKEN || env.VAPID_PRIVATE_KEY || ""; }
function cleanActivitySession(raw, auth) {
  if (!raw || typeof raw !== "object") return null;
  const sid = String(raw.session_id || raw.sid || "").slice(0, 64);
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(sid)) return null;
  const ts = v => {
    const n = typeof v === "number" ? v : Date.parse(v || "");
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  };
  const iso = n => new Date(n).toISOString();
  const started = ts(raw.started_at), last = ts(raw.last_at);
  if (!started || !last || last < started || last > Date.now() + 86400000) return null;
  const segs = (Array.isArray(raw.segments) ? raw.segments : []).slice(-200).map(g => {
    const from = ts(g && g.from), to = ts(g && g.to);
    return { place: String((g && (g.label || g.place)) || "").slice(0, 120),
             from: from ? iso(from) : null, to: to ? iso(to) : null };
  }).filter(g => g.place && g.from);
  const ended = ts(raw.ended_at);
  return {
    session_id: sid, user_id: auth.user.id,
    name: String((auth.profile && auth.profile.display_name) || "").slice(0, 60),
    role: String((auth.profile && auth.profile.role) || "member").slice(0, 20),
    started_at: iso(started), last_at: iso(last),
    ended_at: ended ? iso(ended) : null,
    device: String(raw.device || "").slice(0, 80),
    segments: segs
  };
}
async function loadActivity(env) {
  const secret = activitySecret(env);
  if (!secret) return null;
  const byKey = new Map();
  const add = list => {
    for (const s of (Array.isArray(list) ? list : [])) {
      if (!s || !(s.session_id || s.sid) || !s.user_id) continue;
      const k = s.user_id + ":" + (s.session_id || s.sid), old = byKey.get(k);
      if (!old || (s.last_at || 0) >= (old.last_at || 0)) byKey.set(k, s);
    }
  };
  try { const row = await sbGetSetting(ACTIVITY_KEY); if (row && row.box) add(await decryptJSON(secret, row.box)); } catch (_) {}
  try { const c = await cacheGetJSON(ACTIVITY_CACHE); if (c && c.box) add(await decryptJSON(secret, c.box)); } catch (_) {}
  const cutoff = Date.now() - 30 * 86400000;
  return Array.from(byKey.values())
    .filter(s => Date.parse(s.last_at || "") >= cutoff)
    .sort((a, b) => String(b.last_at || "").localeCompare(String(a.last_at || "")))
    .slice(0, 300);
}
async function saveActivity(env, jwt, sessions) {
  const secret = activitySecret(env);
  if (!secret) return { cache: false, db: false };
  const box = await encryptJSON(secret, sessions);
  let cache = false, db = false;
  try { await cachePutJSON(ACTIVITY_CACHE, { box }); cache = true; } catch (_) {}
  try { db = await sbUpsertSetting(jwt, ACTIVITY_KEY, { box }); } catch (_) {}
  return { cache, db };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/turn") {
      // Cloudflare TURN: بيانات قصيرة العمر للمستخدم المسجل فقط.
      // المفتاح الطويل يبقى سراً في Worker ولا يصل إلى الواجهة أبداً.
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host &&
          !/\.vercel\.app$/.test(new URL(origin).host) &&
          !/\.github\.io$/.test(new URL(origin).host)) return json({ error: "origin" }, 403);
      let body = {};
      try { body = await request.json(); } catch (_) {}
      const auth = await verifyUser(env, requestToken(request, body));
      if (!auth || auth.errorCode) return json({ error: "unauthorized" }, 401);
      const keyId = env.TURN_KEY_ID || env.CLOUDFLARE_TURN_KEY_ID;
      const keyToken = env.TURN_KEY_API_TOKEN || env.CLOUDFLARE_TURN_KEY_API_TOKEN;
      if (!keyId || !keyToken) return json({ error: "turn_not_configured" }, 503);
      try {
        const r = await fetch("https://rtc.live.cloudflare.com/v1/turn/keys/" +
          encodeURIComponent(keyId) + "/credentials/generate-ice-servers", {
          method: "POST",
          headers: { Authorization: "Bearer " + keyToken, "Content-Type": "application/json" },
          body: JSON.stringify({ ttl: 3600, customIdentifier: auth.user.id })
        });
        if (!r.ok) return json({ error: "turn_upstream", status: r.status }, 502);
        const data = await r.json();
        let servers = data && data.iceServers;
        if (servers && !Array.isArray(servers)) servers = [servers];
        if (!Array.isArray(servers) || !servers.length) return json({ error: "turn_bad_response" }, 502);
        servers = servers.map(s => {
          const urls = (Array.isArray(s.urls) ? s.urls : [s.urls]).filter(u => u && !/:53(\?|$)/.test(u));
          const out = { urls };
          if (s.username) out.username = s.username;
          if (s.credential) out.credential = s.credential;
          return out;
        }).filter(s => s.urls.length);
        return json({ iceServers: servers, ttl: 3600 });
      } catch (_) { return json({ error: "turn_unreachable" }, 502); }
    }
    if (url.pathname === "/api/welcome") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host &&
          !/\.vercel\.app$/.test(new URL(origin).host) &&
          !/\.github\.io$/.test(new URL(origin).host)) return json({ error: "origin" }, 403);
      let body = {}; try { body = await request.json(); } catch (_) {}
      const auth = await verifyUser(env, requestToken(request, body));
      if (!auth || auth.errorCode) return json({ error: "unauthorized" }, 401);
      if (auth.user.id === OWNER_ID) return json({ ok: true, owner: true });
      const svc = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || env.SB_SERVICE_KEY;
      if (!svc) return json({ error: "welcome_not_configured" }, 503);
      const headers = { apikey: svc, Authorization: "Bearer " + svc, "Content-Type": "application/json" };
      try {
        const mine = await fetch(SB_URL + "/rest/v1/conversation_members?select=conversation_id&user_id=eq." + encodeURIComponent(auth.user.id), { headers });
        const rows = mine.ok ? await mine.json() : [];
        for (const row of rows || []) {
          const q = await fetch(SB_URL + "/rest/v1/conversations?select=id,type&id=eq." + encodeURIComponent(row.conversation_id), { headers });
          const convs = q.ok ? await q.json() : [];
          if (!convs[0] || convs[0].type !== "direct") continue;
          const mq = await fetch(SB_URL + "/rest/v1/conversation_members?select=user_id&conversation_id=eq." + encodeURIComponent(row.conversation_id), { headers });
          const members = mq.ok ? await mq.json() : [];
          if (members.some(m => m.user_id === OWNER_ID)) return json({ ok: true, conversation_id: row.conversation_id, existing: true });
        }
        const cr = await fetch(SB_URL + "/rest/v1/conversations", { method: "POST",
          headers: Object.assign({}, headers, { Prefer: "return=representation" }),
          body: JSON.stringify({ type: "direct", created_by: OWNER_ID }) });
        if (!cr.ok) return json({ error: "welcome_create_failed", status: cr.status }, 502);
        const created = await cr.json();
        const convId = created && created[0] && created[0].id;
        if (!convId) return json({ error: "welcome_create_failed" }, 502);
        const mr = await fetch(SB_URL + "/rest/v1/conversation_members", { method: "POST",
          headers: Object.assign({}, headers, { Prefer: "return=minimal" }),
          body: JSON.stringify([
            { conversation_id: convId, user_id: OWNER_ID, role: "owner" },
            { conversation_id: convId, user_id: auth.user.id, role: "member" }
          ]) });
        if (!mr.ok) {
          await fetch(SB_URL + "/rest/v1/conversations?id=eq." + encodeURIComponent(convId), { method: "DELETE", headers });
          return json({ error: "welcome_members_failed", status: mr.status }, 502);
        }
        return json({ ok: true, conversation_id: convId });
      } catch (_) { return json({ error: "welcome_unreachable" }, 502); }
    }
    if (url.pathname === "/api/activity") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host &&
          !/\.vercel\.app$/.test(new URL(origin).host) &&
          !/\.github\.io$/.test(new URL(origin).host)) return json({ error: "origin" }, 403);
      let body;
      try { body = await request.json(); } catch (_) { return json({ error: "bad" }, 400); }
      const authToken = requestToken(request, body);
      const auth = await verifyUser(env, authToken);
      if (!auth || auth.errorCode) return json({ error: "unauthorized" }, 401);
      if (!activitySecret(env)) return json({ error: "unavailable" }, 503);
      const action = String(body.action || "track");
      if (action === "track") {
        const sess = cleanActivitySession(body.session, auth);
        if (!sess) return json({ error: "bad_session" }, 400);
        const all = await loadActivity(env) || [];
        const idx = all.findIndex(x => x.user_id === sess.user_id && (x.session_id || x.sid) === sess.session_id);
        if (idx >= 0) { if (sess.last_at >= (all[idx].last_at || "")) all[idx] = sess; }
        else all.unshift(sess);
        const saved = await saveActivity(env, authToken, all.slice(0, 300));
        return json({ ok: true, stored: saved.cache || saved.db });
      }
      // القراءة والتنظيف لحساب المالك وحده، حتى لو كان الطالب مديراً آخر
      if (auth.user.id !== OWNER_ID) return json({ error: "not_found" }, 404);
      if (action === "list") {
        const all = await loadActivity(env) || [];
        await saveActivity(env, authToken, all); // توحيد الحفظ الدائم بصلاحية المالك
        return json({ ok: true, sessions: all, now: Date.now() });
      }
      if (action === "clear") {
        const saved = await saveActivity(env, authToken, []);
        return json({ ok: true, stored: saved.cache || saved.db });
      }
      return json({ error: "unknown" }, 400);
    }
    if (url.pathname === "/api/invite-open" || url.pathname === "/api/invite-go") {
      const id = String(url.searchParams.get("id") || "");
      if (/^[a-f0-9]{16,64}$/.test(id)) {
        try { await recordInviteEvent(env, id, url.pathname === "/api/invite-open" ? "open" : "click", request.headers.get("user-agent") || ""); } catch (_) {}
      }
      if (url.pathname === "/api/invite-go")
        return new Response(null, { status: 302, headers: { Location: "https://yehya-chat.vercel.app/", "Cache-Control": "no-store" } });
      const gif = Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), c => c.charCodeAt(0));
      return new Response(gif, { status: 200, headers: { "Content-Type": "image/gif", "Cache-Control": "no-store, no-cache, must-revalidate", Pragma: "no-cache" } });
    }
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
        if (!(pg >= 1 && pg <= 400)) return json({ error: "bad_page" }, 400);
        if (f.startsWith("exam-") && /^[a-z0-9-]+$/.test(f.slice(5))) {
          target = "https://res.cloudinary.com/nvthoael/image/upload/chatpro-exams/" + f.slice(5) +
            "/p" + String(pg).padStart(3, "0") + ".jpg";
        } else if (folders.includes(f)) {
          target = "https://res.cloudinary.com/nvthoael/image/upload/chatpro-books/" + f +
            "/p" + String(pg).padStart(3, "0") + ".jpg";
        } else return json({ error: "bad_page" }, 400);
      } else {
        const u = url.searchParams.get("u") || "";
        let iu;
        try { iu = new URL(u); } catch (_) { return json({ error: "bad_url" }, 400); }
        if (iu.protocol !== "https:" || iu.hostname !== "res.cloudinary.com" ||
            !iu.pathname.startsWith("/nvthoael/")) return json({ error: "bad_url" }, 400);
        target = iu.toString();
      }
      try {
        // تمرير Range كما هو: سفاري يحتاج ردود 206 لتشغيل الفيديو والتقديم فيه
        const range = request.headers.get("Range");
        const upstream = await fetch(target, {
          headers: range ? { Range: range } : {},
          cf: range ? undefined : { cacheEverything: true, cacheTtl: 2592000 }
        });
        if (!upstream.ok && upstream.status !== 206) return json({ error: "media_not_found" }, upstream.status);
        const headers = new Headers();
        headers.set("Content-Type", upstream.headers.get("Content-Type") || "image/jpeg");
        headers.set("Cache-Control", "public, max-age=2592000, immutable");
        headers.set("Accept-Ranges", upstream.headers.get("Accept-Ranges") || "bytes");
        for (const h of ["Content-Range", "Content-Length"]) {
          const v = upstream.headers.get(h);
          if (v) headers.set(h, v);
        }
        return new Response(upstream.body, { status: upstream.status, headers });
      } catch (_) {
        return json({ error: "media_unreachable" }, 502);
      }
    }
    if (url.pathname === "/api/convertpage") {
      // تحويل صفحة كتاب من صورتها إلى كتل نصية منظمة (HTML) عبر Gemini
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host) return json({ error: "origin" }, 403);
      if (!hasGemini(env)) return json({ error: "Gemini غير مفعّل" }, 503);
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
    if (url.pathname === "/api/notify" || url.pathname === "/api/notify-admin") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host &&
          !/\.vercel\.app$/.test(new URL(origin).host)) return json({ error: "origin" }, 403);
      let body;
      try { body = await request.json(); } catch (_) { return json({ error: "طلب غير صالح" }, 400); }
      const authToken = requestToken(request, body);
      const auth = await verifyUser(env, authToken);
      if (!auth || auth.errorCode) return json({ error: "غير مصرّح", code: (auth && auth.errorCode) || "no_auth" }, 401);
      const name = (auth.profile && auth.profile.display_name) ||
        String(auth.user.email || "مستخدم").split("@")[0];
      const isAdmin = !!(auth.profile && auth.profile.role === "admin");

      if (url.pathname === "/api/notify") {
        if (body.type === "push_status") {
          const row = await sbGetSetting("notify_push");
          return json({ ok: true, vapid_public: (row && row.vapid_public) || "" });
        }
        if (body.type === "save_push") {
          const sub = body.subscription;
          if (!sub || typeof sub.endpoint !== "string" || !/^https:\/\//.test(sub.endpoint) ||
              !sub.keys || !sub.keys.p256dh || !sub.keys.auth)
            return json({ error: "اشتراك غير صالح" }, 400);
          const ok = await saveUserPushSub(env, auth.user.id, sub);
          return json({ ok }, ok ? 200 : 503);
        }
        if (body.type === "section_add") {
          const cfg = SECTION_NOTIFY[body.table];
          const id = String(body.id || "");
          if (!cfg || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "طلب غير صالح" }, 400);
          // تحقق من الصف نفسه ومن أن الطالب هو المُضيف (لا إشعارات مزيفة)
          const rr = await fetch(SB_URL + "/rest/v1/" + body.table + "?select=*&id=eq." + id,
            { headers: { apikey: SB_KEY, Authorization: "Bearer " + authToken } });
          const rows = rr.ok ? await rr.json().catch(() => []) : [];
          const row = rows && rows[0];
          if (!row) return json({ ok: true, skipped: "not_found" });
          const creator = row.created_by || row.author_id || row.owner_id || row.updated_by;
          if (creator !== auth.user.id) return json({ ok: true, skipped: "not_creator" });
          if (await inviteNotified("section-" + body.table, id))
            return json({ ok: true, skipped: "already" });
          const locked = cfg.lock ? (row[cfg.lock] && new Date(row[cfg.lock]).getTime() > Date.now())
            : cfg.lockDate ? (row[cfg.lockDate] && String(row[cfg.lockDate]).slice(0,10) > new Date().toISOString().slice(0,10))
            : false;
          const title = locked ? cfg.icon + " شيء جديد بانتظارك في " + cfg.name
                               : cfg.icon + " " + cfg.item + " في " + cfg.name;
          const text = locked
            ? "أضاف " + name + " " + cfg.item + " 🔒 لم يحن وقتها بعد… تحمّس للانتظار ✨"
            : "أضاف " + name + (row.title ? " «" + String(row.title).slice(0,60) + "»" : "") + " — افتح لمشاهدتها";
          const url2 = "https://yehya-chat.vercel.app/#/section/" + cfg.sec;
          let targets;
          if (body.table === "daily_messages" && !row.recipient_id && creator !== OWNER_ID)
            targets = [OWNER_ID]; // رسالة مستخدم بلا مستلم: ليحيى وحده
          else if (row.recipient_id) targets = row.recipient_id === auth.user.id ? [] : [row.recipient_id];
          else if (row.is_admin_only) targets = [];
          else targets = (await cacheGetJSON("https://push-subs.invalid/_index") || [])
            .filter(u => u !== auth.user.id);
          let sent = 0;
          for (const uid of targets.slice(0, 50)) {
            const subs = await userPushSubs(env, uid);
            if (subs.length) { const r = await sendWebPush(env, title, text, subs, url2); if (r.ok) sent++; }
          }
          // اشتراك المدير الأصلي (notify_push) إن لم يكن هو المُضيف ولا توجيه لغيره
          if (!isAdmin && !row.is_admin_only &&
              (!row.recipient_id || (body.table === "daily_messages" && row.recipient_id === OWNER_ID))) {
            const r = await sendWebPush(env, title, text, null, url2); if (r.ok) sent++;
          }
          return json({ ok: true, push_targets: targets.length, push_sent: sent, locked: !!locked });
        }
        const type = body.type === "message" ? "message" : "entry";
        if (isAdmin) return json({ ok: true, skipped: "admin" });
        // دخول حساب المساعد لا يُشعِر المدير (طلب Yehya)؛ رسائله تُشعِر كالمعتاد
        if (type === "entry" && auth.user.id === ASSISTANT_ID)
          return json({ ok: true, skipped: "assistant_entry" });
        // منع التكرار والإزعاج: الدخول مرة كل 30 دقيقة، والرسالة مرة كل 20 ثانية لكل مستخدم
        const memKey = auth.user.id + ":" + type;
        const now = Date.now();
        const windowMs = type === "entry" ? 30 * 60 * 1000 : 20 * 1000;
        if (now - (NOTIFY_MEM.get(memKey) || 0) < windowMs)
          return json({ ok: true, skipped: "recent" });
        NOTIFY_MEM.set(memKey, now);
        const title = type === "entry" ? "🔔 دخل موقعك" : "💬 رسالة جديدة في موقعك";
        const text = type === "entry"
          ? "دخل " + name + " موقع ChatPro الساعة " + riyadhTime() + " بتوقيت الرياض."
          : "أرسل " + name + " رسالة جديدة في ChatPro الساعة " + riyadhTime() + " بتوقيت الرياض.";
        const result = await notifyAdmin(env, title, text);
        return json({ ok: true, telegram: result.telegram.ok, push: result.push.ok });
      }

      // /api/notify-admin — للمدير فقط
      if (!isAdmin) return json({ error: "للمدير فقط" }, 403);
      const action = String(body.action || "status");
      if (action === "status") {
        const pushRow = await sbGetSetting("notify_push");
        const tgRow = await sbGetSetting("notify_telegram");
        let subCount = 0;
        if (pushRow && env.VAPID_PRIVATE_KEY) {
          const subs = await decryptJSON(env.VAPID_PRIVATE_KEY, pushRow.box);
          if (Array.isArray(subs)) subCount = subs.length;
        }
        let hasChat = false;
        if (tgRow && env.TELEGRAM_BOT_TOKEN) {
          const d = await decryptJSON(env.TELEGRAM_BOT_TOKEN, tgRow.box);
          hasChat = !!(d && d.chat_id);
        }
        return json({ ok: true,
          telegram_token: !!env.TELEGRAM_BOT_TOKEN, telegram_chat: hasChat,
          vapid_secret: !!env.VAPID_PRIVATE_KEY,
          vapid_public: (pushRow && pushRow.vapid_public) || "",
          push_subscriptions: subCount });
      }
      if (action === "save-vapid-public") {
        const pub = String(body.vapid_public || "");
        if (b64uDecode(pub).length !== 65) return json({ error: "مفتاح غير صالح" }, 400);
        const ok = await sbUpsertSetting(authToken, "notify_push",
          { vapid_public: pub, box: null });
        return json({ ok }, ok ? 200 : 502);
      }
      if (action === "save-subscription") {
        if (!env.VAPID_PRIVATE_KEY)
          return json({ error: "أضف سر VAPID_PRIVATE_KEY في Cloudflare أولاً" }, 503);
        const sub = body.subscription;
        if (!sub || typeof sub.endpoint !== "string" || !/^https:\/\//.test(sub.endpoint) ||
            !sub.keys || !sub.keys.p256dh || !sub.keys.auth)
          return json({ error: "اشتراك غير صالح" }, 400);
        const row = await sbGetSetting("notify_push");
        if (!row || !row.vapid_public) return json({ error: "ولّد المفتاح أولاً" }, 409);
        let subs = await decryptJSON(env.VAPID_PRIVATE_KEY, row.box);
        if (!Array.isArray(subs)) subs = [];
        subs = subs.filter(function (s) { return s.endpoint !== sub.endpoint; });
        subs.push({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
        await saveUserPushSub(env, auth.user.id, sub);
        const box = await encryptJSON(env.VAPID_PRIVATE_KEY, subs.slice(-5));
        const ok = await sbUpsertSetting(authToken, "notify_push",
          { vapid_public: row.vapid_public, box });
        return json({ ok, subscriptions: subs.length }, ok ? 200 : 502);
      }
      if (action === "discover-telegram") {
        if (!env.TELEGRAM_BOT_TOKEN)
          return json({ error: "أضف سر TELEGRAM_BOT_TOKEN في Cloudflare أولاً" }, 503);
        try {
          const r = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/getUpdates");
          const data = await r.json();
          const chats = [];
          for (const u of (data.result || [])) {
            const chat = u.message && u.message.chat;
            if (chat && !chats.some(function (c) { return c.id === chat.id; }))
              chats.push({ id: chat.id, name: chat.first_name || chat.title || chat.username || "" });
          }
          return json({ ok: true, chats });
        } catch (_) { return json({ error: "تعذّر الوصول إلى تيليجرام" }, 502); }
      }
      if (action === "save-chat-id") {
        if (!env.TELEGRAM_BOT_TOKEN)
          return json({ error: "أضف سر TELEGRAM_BOT_TOKEN في Cloudflare أولاً" }, 503);
        const chatId = body.chat_id;
        if (!chatId || !/^-?\d+$/.test(String(chatId))) return json({ error: "معرّف غير صالح" }, 400);
        const box = await encryptJSON(env.TELEGRAM_BOT_TOKEN, { chat_id: String(chatId) });
        const ok = await sbUpsertSetting(authToken, "notify_telegram", { box });
        return json({ ok }, ok ? 200 : 502);
      }
      if (action === "test") {
        const result = await notifyAdmin(env, "🔔 تجربة إشعارات ChatPro",
          "هذه رسالة تجريبية يا يحيى، إشعارات موقعك تعمل ✅ " + riyadhTime() + " بتوقيت الرياض.");
        return json({ ok: true, telegram: result.telegram, push: result.push });
      }
      return json({ error: "إجراء غير معروف" }, 400);
    }

    if (url.pathname === "/api/invite") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host &&
          !/\.vercel\.app$/.test(new URL(origin).host)) return json({ error: "origin" }, 403);
      let body;
      try { body = await request.json(); } catch (_) { return json({ error: "طلب غير صالح" }, 400); }
      const authToken = requestToken(request, body);
      const auth = await verifyUser(env, authToken);
      if (!auth || auth.errorCode) return json({ error: "غير مصرّح", code: (auth && auth.errorCode) || "no_auth" }, 401);
      if (!(auth.profile && auth.profile.role === "admin"))
        return json({ error: "الدعوات للمدير فقط",
          code: auth.profile ? "not_admin" : (auth.profileWhy || "profile_missing") }, 403);
      if (body.action === "replies") {
        const saved = await sbGetSetting("invite_replies");
        const known = (saved && saved.items) || [];
        const res = await fetchInviteReplies(env).catch(() => ({ ok: false, why: "imap" }));
        if (!res.ok) return json({ ok: true, items: known, why: res.why });
        const knownIds = new Set(known.map(x => x.id));
        const fresh = res.items.filter(x => !knownIds.has(x.id));
        const items = res.items.slice(0, 50);
        await sbUpsertSetting(authToken, "invite_replies", { items });
        for (const f of fresh.slice(0, 3))
          await notifyAdmin(env, "📬 رد جديد على دعوة ChatPro",
            "من: " + f.from + "\n" + (f.text || f.subject).slice(0, 300));
        return json({ ok: true, items, fresh: fresh.length });
      }
      if (body.action === "clear-log") {
        INVITE_EVENTS.clear();
        await sbUpsertSetting(authToken, "invite_log", { items: [] });
        return json({ ok: true, items: [] });
      }
      if (body.action === "status")
        return json({ ok: true, gmail_configured: !!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD) });
      if (body.action === "log") {
        const rawItems = await inviteLogItems();
        for (const it of rawItems) if (it && it.id) await loadInviteEvent(it.id);
        const items = mergeInviteEvents(rawItems);
        await sbUpsertSetting(authToken, "invite_log", { items });
        return json({ ok: true, items });
      }
      const to = String(body.email || "").trim().toLowerCase().slice(0, 254);
      const name = String(body.name || "").trim().slice(0, 60).replace(/[\r\n<>]/g, "");
      const msg = String(body.message || "").trim().slice(0, 500);
      if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(to))
        return json({ error: "اكتب بريداً صحيحاً" }, 400);
      // حد الدعوات: 5 لكل بريد في اليوم، و50 دعوة إجمالاً في اليوم (بتوقيت الرياض)،
      // ويُحسب من سجل الدعوات المحفوظ حتى لا ينسى الخادم عند تبدّل نسخته.
      const riyadhDay = d => new Intl.DateTimeFormat("en-CA",
        { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
      const today = riyadhDay(new Date());
      const dayKey = auth.user.id + ":" + today, toKey = "to:" + to + ":" + today;
      // العدّ من السجل المحفوظ فقط، حتى يعمل تنظيف السجل وتصفير عدّاد
      // اليوم فعلياً ولا تبقى أعداد قديمة في ذاكرة نسخة الخادم.
      let sentToday = 0, sentToToday = 0;
      try {
        const log = await inviteLogItems();
        const todays = log.filter(x => x && x.sent_at && riyadhDay(new Date(x.sent_at)) === today);
        sentToday = todays.length;
        sentToToday = todays.filter(x => String(x.to || "").toLowerCase() === to).length;
      } catch (_) {}
      if (sentToToday >= 5)
        return json({ error: "وصلت حد الدعوات لهذا البريد اليوم (5)، جرّب غداً" }, 429);
      if (sentToday >= 50)
        return json({ error: "وصلت حد الدعوات اليومي (50)، جرّب غداً" }, 429);
      const inviter = (auth.profile && auth.profile.display_name) || "YEHYA";
      const trackId = Array.from(crypto.getRandomValues(new Uint8Array(12)),
        b => b.toString(16).padStart(2, "0")).join("");
      const res = await sendGmailInvite(env, to, name, msg, inviter, trackId);
      if (!res.ok) {
        if (res.why === "no_gmail_secrets")
          return json({ error: "أضف سرّي GMAIL_USER و GMAIL_APP_PASSWORD في Cloudflare أولاً", why: res.why }, 503);
        return json({ error: "تعذّر إرسال الدعوة الآن", why: res.why }, 502);
      }
      INVITE_MEM.set(dayKey, sentToday + 1);
      INVITE_MEM.set(toKey, sentToToday + 1);
      try {
        const items = mergeInviteEvents(await inviteLogItems());
        items.unshift({ id: trackId, to, name, sent_at: new Date().toISOString(),
          delivered_at: null, opened_at: null, opens: 0, clicked_at: null, clicks: 0, pixel_at: null, pixels: 0 });
        await sbUpsertSetting(authToken, "invite_log", { items: items.slice(0, 100) });
      } catch (_) {}
      return json({ ok: true, to: to, id: trackId });
    }
    if (url.pathname === "/api/homework") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host) return json({ error: "origin" }, 403);
      if (!env.AI && !hasGemini(env)) return json({ error: "الذكاء الاصطناعي غير مفعّل بعد في Cloudflare" }, 503);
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
      if (!env.AI && !hasGemini(env)) return json({ error: "الذكاء الاصطناعي غير مفعّل بعد في Cloudflare" }, 503);
      let body;
      try { body = await request.json(); } catch (_) { return json({ error: "طلب غير صالح" }, 400); }
      const mode = ["explain", "ask", "exercise", "summary-page", "summary-lesson", "explain-lesson"].includes(body.mode) ? body.mode : "explain";
      const scope = body.scope === "lesson" || mode === "summary-lesson" || mode === "explain-lesson" ? "lesson" : "page";
      const lessonText = String(body.lessonText || "").trim().slice(0, 30000);
      const lessonPages = String(body.lessonPages || "").trim().slice(0, 20);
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
      const clientPageText = String(body.pageText || "").trim().slice(0, 9000);
      let pageHalves = [];
      const imageUrl = String(body.imageUrl || "").trim();
      const needsPageReadEarly = mode === "explain" || mode === "summary-page" ||
        (mode === "exercise" && !question) ||
        (mode === "ask" && /الصفحة|الشكل|الجدول|المثال|التدريب|في الصورة/.test(question));
      if (image && (!/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > 3500000)) {
        return json({ error: "الصورة كبيرة أو غير مدعومة، جرّب صورة أصغر" }, 400);
      }
      if (!image && imageUrl && needsPageReadEarly && clientPageText.length < 80) {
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
      } else if (scope === "lesson" && lessonText) {
        const wantSummary = mode === "summary-lesson" || /لخّص|لخص|تلخيص|خلاصة/.test(question);
        prompt = where + "النطاق المطلوب: الدرس كاملاً بجميع صفحاته (" + (lessonPages || "") + ")، لا الصفحة الحالية وحدها.\n" +
          (wantSummary
            ? "لخّص الدرس كاملاً تلخيصاً منظماً يغطي جميع صفحاته: ابدأ بسطر «📚 تلخيص الدرس كاملاً: " + lesson + " (صفحات " + lessonPages + ")»، ثم عناوين فرعية لكل محور في الدرس بترتيب الكتاب، ونقاط موجزة تحت كل محور، والقوانين والتعريفات المهمة، وخلاصة أخيرة. لا تقتصر على صفحة واحدة ولا تذكر أنك لخصت صفحة."
            : "اشرح الدرس كاملاً بجميع صفحاته شرحاً منظماً: ابدأ بسطر «📖 شرح الدرس كاملاً: " + lesson + " (صفحات " + lessonPages + ")»، ثم عناصره بترتيب الكتاب محوراً محوراً مع التعريفات والقوانين والأمثلة، وخلاصة وسؤال تأكد. لا تقتصر على صفحة واحدة.") +
          "\nنص صفحات الدرس كاملة كما استُخرج من الكتاب (مصدرك الوحيد):\n" + lessonText;
      } else if (mode === "summary-page") {
        prompt = where + "النطاق المطلوب: هذه الصفحة فقط (صفحة " + page + ")، لا الدرس كله. لخّص ما في هذه الصفحة وحدها في نقاط موجزة بعناوينها، وابدأ بسطر «📌 تلخيص صفحة " + page + " فقط».";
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
      // شرح/تلخيص الدرس كاملاً محفوظان مشتركاً بعد أول توليد: جاهزان فوراً لكل طالب
      let lessonCacheReq = null;
      if ((mode === "summary-lesson" || mode === "explain-lesson") && lessonText && typeof caches !== "undefined") {
        const rawKey = [mode, subject, lesson, lessonPages, ["f","sweet"].includes(body.addressForm) ? body.addressForm : "m"].join("|");
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rawKey));
        const hex = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
        lessonCacheReq = new Request("https://chatpro-lesson-cache.invalid/" + hex);
        try { const hit = await caches.default.match(lessonCacheReq);
          if (hit) return json({ answer: await hit.text(), lessonCached: true }); } catch (_) {}
      }
      try {
        const o = notUnderstood ? { maxTokens: 400, cheap: true } : (mode === "ask" ? { maxTokens: 600, cheap: true } : {});
        const needsPageRead = needsPageReadEarly;
        let answer;
        LAST_PAGE_TEXT = ""; LAST_OCR_CACHED = false;
        if (scope === "lesson" && lessonText) {
          answer = await runText(env, prompt, TUTOR_SYSTEM + "\n" + addressInstruction(body.addressForm), history, { maxTokens: 1800 });
        } else if (clientPageText.length >= 80 && (needsPageRead || mode === "ask")) {
          // نص الصفحة محفوظ على جهاز الطالب: شرح/تلخيص/متابعة من النص، بلا صورة ولا OCR
          LAST_PAGE_TEXT = clientPageText; LAST_OCR_CACHED = true;
          answer = await runText(env, groundedPrompt(prompt, clientPageText),
            TUTOR_SYSTEM + "\n" + addressInstruction(body.addressForm), history, o);
        } else if (image && needsPageRead) {
          answer = await runPageVision(env, prompt, [image].concat(pageHalves),
            TUTOR_SYSTEM + "\n" + addressInstruction(body.addressForm), history, o, imageUrl || "");
        } else {
          answer = await runText(env, prompt, TUTOR_SYSTEM + "\n" + addressInstruction(body.addressForm), history, o);
        }
        if (lessonCacheReq && answer) { try { await caches.default.put(lessonCacheReq,
          new Response(answer, { headers: { "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=31536000, immutable" } })); } catch (_) {} }
        return json({ answer, pageText: LAST_PAGE_TEXT || undefined, ocrCached: LAST_OCR_CACHED || undefined });
      } catch (e) {
        return json({ error: aiErrorMessage(e) || "تعذّر الشرح الآن، جرّب مرة أخرى بعد قليل", detail: (String(e && e.message || e).slice(0, 200) + (GEMINI_DIAG ? " | gemini: " + GEMINI_DIAG : "")) }, 502);
      }
    }
    if (url.pathname === "/api/questions") {
      if (request.method !== "POST") return json({ error: "method" }, 405);
      const origin = request.headers.get("Origin") || "";
      if (origin && new URL(origin).host !== url.host) return json({ error: "origin" }, 403);
      if (!env.AI && !hasGemini(env)) return json({ error: "الذكاء الاصطناعي غير مفعّل بعد في Cloudflare" }, 503);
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
      let pageText = String(body.pageText || "").trim().slice(0, 9000);
      let ocrCached = pageText.length >= 80;
      if (pageText.length < 80 && imageUrl) pageText = await getCachedPageText(imageUrl), ocrCached = pageText.length >= 80;
      if (pageText.length < 80 && imageUrl) {
        let iu;
        try { iu = new URL(imageUrl); } catch (_) { return json({ error: "رابط صورة غير صالح" }, 400); }
        if (iu.protocol !== "https:" || iu.hostname !== "res.cloudinary.com" ||
            !/^\/nvthoael\/image\/upload\/chatpro-books\/[a-z0-9-]+\/p\d{3}\.jpg$/.test(iu.pathname)) {
          return json({ error: "رابط صورة غير مسموح" }, 400);
        }
        try { pageText = await transcribeImage(env, await fetchAsDataUrl(iu.toString()));
              if (pageText.length >= 80) await putCachedPageText(imageUrl, pageText); }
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
          await runText(env, prompt, QUESTIONS_SYSTEM + "\n" + addressInstruction(body.addressForm) + " طبّق صيغة المخاطبة هذه في حقل why فقط، لا في نص السؤال أو الخيارات.", [], { temperature: 0.9, maxTokens: 2400, json: true }),
          avoidSet, count);
        if (questions.length < Math.min(3, count)) {
          // محاولة ثانية ببذرة مختلفة إن جاءت الصيغة ناقصة
          const retry = parseQuestions(
            await runText(env, prompt + "\nتنبيه: التزم بصيغة JSON حرفياً واكتب " + count + " أسئلة كاملة.",
              QUESTIONS_SYSTEM + "\n" + addressInstruction(body.addressForm) + " طبّق صيغة المخاطبة هذه في حقل why فقط، لا في نص السؤال أو الخيارات.", [], { temperature: 0.7, maxTokens: 2400, json: true }),
            avoidSet, count);
          const have = new Set(questions.map(function (q) { return qNormW(q.q); }));
          retry.forEach(function (q) { if (!have.has(qNormW(q.q))) questions.push(q); });
          questions = questions.slice(0, count);
        }
        if (!questions.length) return json({ error: "لم تصل أسئلة صالحة، جرّب مرة أخرى" }, 502);
        return json({ questions, pageText: pageText || undefined, ocrCached: ocrCached || undefined });
      } catch (e) {
        return json({ error: aiErrorMessage(e) || "تعذّر توليد أسئلة جديدة الآن، جرّب مرة أخرى بعد قليل", detail: (String(e && e.message || e).slice(0, 200) + (GEMINI_DIAG ? " | gemini: " + GEMINI_DIAG : "")) }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
