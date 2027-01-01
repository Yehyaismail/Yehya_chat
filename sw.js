// ============================================================================
// sw.js — العمل بغير إنترنت لقسم «دراستي» وواجهة ChatPro
// - الملفات الثابتة والدروس (study.js): من الكاش أولاً مع تحديث بالخلفية
// - التنقّل: الشبكة أولاً، وعند انقطاع النت تُفتح النسخة المحفوظة
// - Supabase / Cloudinary / أي API: شبكة فقط، لا تُحفظ أبداً في الكاش
// عند نشر تحديث جديد ارفع رقم النسخة هنا ليُستبدل الكاش القديم.
// ============================================================================
const CACHE = "chatpro-offline-v152";
const STUDY_CACHE = "chatpro-study-v1";
const BOOK_CACHE = "chatpro-book-pages-v2";
const MEDIA_CACHE = "chatpro-media-v1";

const PRECACHE = ["/",
  "/manifest.webmanifest",
  "/icon.svg",
  "/js/compat.js?v=1",
  "/js/offline-data.js?v=9",
  "/js/vendor/supabase.js?v=1",
  "/js/auth-guard.js?v=1",
  "/js/config.js?v=52",
  "/js/cloudinary.js?v=57",
  "/js/drive-media.js?v=7",
  "/js/chat.js?v=91",
  "/js/memories.js?v=55",
  "/js/special_dates.js?v=52",
  "/js/story.js?v=54",
  "/js/future.js?v=54",
  "/js/daily.js?v=55",
  "/js/shared.js?v=52",
  "/js/time_capsule.js?v=54",
  "/js/surprise_box.js?v=54",
  "/js/guide.js?v=52",
  "/js/media.js?v=57",
  "/js/admin.js?v=55",
  "/js/admin_users.js?v=57",
  "/js/admin_stats.js?v=59",
  "/js/db_usage.js?v=52",
  "/js/notify.js?v=60",
  "/js/profile.js?v=55",
  "/js/calendar.js?v=3",
  "/js/telemetry.js?v=2",
  "/js/app.js?v=82",
  "/js/quick_links.js?v=59",
  "/js/back-button.js?v=57",
  "/js/media-fallback.js?v=3",
  "/js/offline.js?v=3",
  "/js/push-notify.js?v=9",
  "/js/invite.js?v=11",
  "/js/study.js?v=75"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // كل ملف على حدة حتى لا يفشل التثبيت كله بسبب ملف واحد
      return Promise.all(PRECACHE.map(function (url) {
        if (url.indexOf("/js/study.js") === 0) {
          return caches.open(STUDY_CACHE).then(function (sc) {
            return sc.match(url).then(function (hit) { return hit || sc.add(url); });
          }).catch(function () {});
        }
        return cache.add(url).catch(function () { /* يُحفظ لاحقاً عند أول طلب */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== BOOK_CACHE && k !== MEDIA_CACHE && k !== STUDY_CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (event) {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function isApiRequest(url) {
  return url.hostname.endsWith(".supabase.co") ||
    url.hostname === "api.cloudinary.com" ||
    url.hostname === "api.ipify.org";
}


// سفاري يرفض أي ردّ «محوَّل» يقدّمه عامل الخدمة للتنقّل
// (Cloudflare يحوّل /index.html إلى /) — نعيد بناء الرد نظيفاً بلا تحويل
function cleanResponse(res) {
  if (!res || !res.redirected) return Promise.resolve(res);
  return res.clone().blob().then(function (body) {
    return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  }).catch(function () { return res; });
}

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return; // الكتابة والدخول: شبكة فقط
  const url = new URL(req.url);
  if (isApiRequest(url)) return; // بيانات حية: لا كاش أبداً

  // التنقّل: النسخة المحفوظة فوراً (إقلاع التطبيق المثبّت بلا انتظار الشبكة)
  // مع تحديث بالخلفية؛ وإن تغيّرت الصفحة يُبلَّغ التطبيق فيظهر شريط التحديث
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match("/").then(function (cachedRaw) {
        return cleanResponse(cachedRaw).then(function (cached) {
          const network = fetch(req).then(function (resRaw) {
            return cleanResponse(resRaw).then(function (res) {
              if (res && res.ok) {
                const copy = res.clone();
                const check = res.clone();
                caches.open(CACHE).then(function (c) { c.put("/", copy); });
                if (cached) {
                  Promise.all([cached.clone().text(), check.text()]).then(function (t) {
                    if (t[0] !== t[1]) {
                      clients.matchAll({ type: "window" }).then(function (list) {
                        list.forEach(function (c) { c.postMessage("UPDATE_AVAILABLE"); });
                      });
                    }
                  }).catch(function () {});
                }
              }
              return res;
            });
          }).catch(function () { return cached; });
          return cached || network;
        });
      })
    );
    return;
  }

  // صفحات الكتب: عبر موقعنا نفسه (/api/bookpage) أو Cloudinary مباشرة.
  // كاش أولاً لتعمل بغير نت بعد أول فتح، وعند فشل الشبكة لا نرفض الطلب بصمت.
  if ((url.origin === self.location.origin && url.pathname === "/api/bookpage") ||
      (url.hostname === "res.cloudinary.com" && url.pathname.indexOf("/chatpro-books/") >= 0)) {
    event.respondWith(
      caches.open(BOOK_CACHE).then(function (c) {
        return c.match(req).then(function (cached) {
          if (cached) return cached;
          return fetch(req).then(function (res) {
            if (res && res.ok) c.put(req, res.clone());
            return res;
          }).catch(function () {
            // محاولة أخيرة بتجاوز كاش المتصفح
            return fetch(req.url, { cache: "reload" });
          });
        });
      })
    );
    return;
  }

  // صور الوسائط التي شوهدت بالنت: تُحفظ لتظهر بغير نت في المحادثات والأقسام
  // طلبات Range (تشغيل/تقديم الفيديو) تمر للشبكة مباشرة، لا تُخدَم من الكاش
  if (req.headers.get("range")) return;
  if ((url.hostname === "res.cloudinary.com" && req.destination === "image") ||
      (url.origin === self.location.origin && url.pathname === "/api/media" && req.destination === "image") ||
      (url.origin === self.location.origin && url.pathname === "/api/drive" &&
        url.searchParams.get("action") === "media" && req.destination === "image")) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(function (c) {
        return c.match(req).then(function (cached) {
          if (cached) return cached;
          return fetch(req).then(function (res) {
            if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone());
            return res;
          });
        });
      })
    );
    return;
  }

  const isStatic = url.origin === self.location.origin &&
    /\.(js|css|svg|webmanifest|png|jpg|jpeg|webp|woff2?)$/.test(url.pathname);
  const isCdnLib = url.hostname === "cdn.jsdelivr.net";

  if (isStatic || isCdnLib) {
    // كاش أولاً (يعمل بغير نت) مع تحديث صامت بالخلفية عند توفر النت
    event.respondWith(
      (url.pathname === "/js/study.js" ? caches.open(STUDY_CACHE).then(function(c){return c.match(req);}) : caches.match(req, { ignoreSearch: false })).then(function (cached) {
        const network = fetch(req).then(function (res) {
          if (res && (res.ok || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(url.pathname === "/js/study.js" ? STUDY_CACHE : CACHE).then(function (c) { c.put(req, copy); });
          }
          return res;
        }).catch(function () { return cached; });
        return cached || network;
      })
    );
    return;
  }

  // أي شيء آخر: شبكة أولاً ثم كاش
  event.respondWith(
    fetch(req).catch(function () { return caches.match(req); })
  );
});

/* ===== إشعارات الموقع (Web Push): دخول مستخدم / رسالة جديدة ===== */
self.addEventListener("push", function (event) {
  let data = { title: "🔔 ChatPro", body: "حدث جديد في موقعك", url: "/" };
  try { if (event.data) data = Object.assign(data, event.data.json()); } catch (_) {}
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body, icon: "/icon.svg", badge: "/icon.svg",
    dir: "rtl", lang: "ar", data: { url: data.url || "/" }
  }));
});
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (const c of list) { if ("focus" in c) return c.focus(); }
    return clients.openWindow(url);
  }));
});
