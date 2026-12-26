// بكسل فتح دعوة ChatPro: يمرّر GET إلى الـWorker ويعيد الصورة كما هي.
module.exports = async (req, res) => {
  try {
    const id = encodeURIComponent(String((req.query && req.query.id) || ""));
    const upstream = await fetch("https://yehya-chat.yehyaa.workers.dev/api/invite-open?id=" + id,
      { headers: { "user-agent": String(req.headers["user-agent"] || "") } });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.status(200)
      .setHeader("content-type", "image/gif")
      .setHeader("cache-control", "no-store, no-cache, must-revalidate")
      .send(buf);
  } catch (_) {
    res.status(200).setHeader("content-type", "image/gif")
      .send(Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64"));
  }
};
