// رابط دعوة ChatPro المتتبَّع: يسجّل الضغط في الـWorker ثم يحوّل للموقع.
module.exports = async (req, res) => {
  const id = encodeURIComponent(String((req.query && req.query.id) || ""));
  try {
    await fetch("https://yehya-chat.yehyaa.workers.dev/api/invite-go?id=" + id,
      { redirect: "manual", headers: { "user-agent": String(req.headers["user-agent"] || "") } });
  } catch (_) {}
  res.status(302).setHeader("location", "https://yehya-chat.vercel.app/")
    .setHeader("cache-control", "no-store").end();
};
