// وكيل خادمي لنسخة Vercel: صفحات الكتب عبر Cloudflare Worker
// حتى لا يحتاج متصفح الزائر للوصول إلى res.cloudinary.com أو workers.dev مباشرة.
const UPSTREAM = "https://yehya-chat.yehyaa.workers.dev";

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }
  try {
    const qs = new URL(req.url, "http://localhost").search;
    const upstream = await fetch(UPSTREAM + "/api/bookpage" + qs);
    const buf = Buffer.from(await upstream.arrayBuffer());
    res
      .status(upstream.status)
      .setHeader("content-type", upstream.headers.get("content-type") || "image/jpeg")
      .setHeader("cache-control", "public, max-age=2592000, immutable")
      .send(buf);
  } catch (err) {
    res.status(502).json({ error: "upstream_unreachable" });
  }
};
module.exports.config = { maxDuration: 60 };
