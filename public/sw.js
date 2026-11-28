// minga. Service Worker – macht die App installierbar und lädt die App-Hülle auch bei schlechtem Netz.
// Supabase- und API-Anfragen gehen immer direkt ans Netz (keine veralteten Daten).
const CACHE = "minga-v3"; // Version hochzählen, wenn sich Icons/Hülle ändern
// Lokal (npm run dev) nichts cachen – der Service Worker läuft dort nur für Push-Tests
const DEV = self.location.hostname === "localhost" || self.location.hostname === "127.0.0.1";
const PRECACHE = ["/", "/logo.png", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  if (DEV) return event.waitUntil(self.skipWaiting());
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (DEV || req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, Anthropic, Bilder von außen: nicht anfassen
  if (url.pathname.startsWith("/api/")) return;

  // Seiten: erst Netz, bei Offline die zuletzt gespeicherte Version
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("/"))),
    );
    return;
  }

  // Statische Dateien (JS/CSS/Fonts/Icons): erst Cache, sonst Netz
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.(png|svg|jpg|webp|woff2?)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
  }
});

// ---------------------------------------------------------------------------
// Push-Benachrichtigungen (gesendet von der Edge Function send-push)
// ---------------------------------------------------------------------------
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "minga.", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.tag || "minga",
      data: { url: data.url || "/" },
    }),
  );
});

// Tippen auf die Benachrichtigung → App öffnen bzw. nach vorne holen (nur Seiten von minga.)
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  let url = new URL("/", self.location.origin);
  try {
    const target = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin);
    if (target.origin === self.location.origin) url = target;
  } catch {
    /* ungültige URL → Startseite */
  }
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const win = list.find((c) => new URL(c.url).origin === self.location.origin);
      if (win) return win.focus().then((w) => (w && "navigate" in w ? w.navigate(url.href) : w));
      return self.clients.openWindow(url.href);
    }),
  );
});
