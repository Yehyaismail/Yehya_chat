// وكيل خادمي لنسخة Vercel: يمرّر طلبات المساعد إلى Cloudflare Worker
// حتى لا يحتاج متصفح الزائر للوصول إلى نطاق workers.dev مباشرة.
// المفاتيح والأسرار تبقى في Cloudflare كما هي، ولا شيء منها هنا.
const UPSTREAM = "https://yehya-chat.yehyaa.workers.dev";

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function proxyToWorker(req, res, pathname) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }
  try {
    const body = await readBody(req);
    const upstream = await fetch(UPSTREAM + pathname, {
      method: "POST",
      headers: { "content-type": req.headers["content-type"] || "application/json",
        ...(req.headers.authorization ? { authorization: req.headers.authorization } : {}) },
      body,
    });
    const text = await upstream.text();
    res
      .status(upstream.status)
      .setHeader("content-type", upstream.headers.get("content-type") || "application/json")
      .setHeader("cache-control", "no-store")
      .send(text);
  } catch (err) {
    res.status(502).json({ error: "upstream_unreachable" });
  }
}

module.exports = { proxyToWorker };
