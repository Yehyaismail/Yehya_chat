// وكيل خادمي لنسخة Vercel: وسائط Cloudinary الخاصة بالموقع عبر Cloudflare Worker
// يمرّر Range ويبثّ الرد تدريجياً حتى يشتغل الفيديو ويتقدّم فيه عند الزائر.
const UPSTREAM = "https://yehya-chat.yehyaa.workers.dev";

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }
  try {
    const qs = new URL(req.url, "http://localhost").search;
    const headers = {};
    if (req.headers.range) headers.Range = req.headers.range;
    const upstream = await fetch(UPSTREAM + "/api/media" + qs, { headers });
    res.status(upstream.status);
    res.setHeader("content-type", upstream.headers.get("content-type") || "image/jpeg");
    res.setHeader("cache-control", "public, max-age=2592000, immutable");
    res.setHeader("accept-ranges", upstream.headers.get("accept-ranges") || "bytes");
    for (const h of ["content-range", "content-length"]) {
      const v = upstream.headers.get(h);
      if (v) res.setHeader(h, v);
    }
    if (!upstream.body) { res.end(); return; }
    const reader = upstream.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();
  } catch (err) {
    if (!res.headersSent) res.status(502).json({ error: "upstream_unreachable" });
    else res.end();
  }
};
module.exports.config = { maxDuration: 60 };
