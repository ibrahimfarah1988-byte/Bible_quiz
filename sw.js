// مهم: غيّر رقم النسخة (v2 ← v3 ...) كل مرة تعدّل فيها index.html أو أي ملف تاني
const CACHE_PREFIX = "quiz-game-";
const CACHE_NAME = CACHE_PREFIX + "v4";
const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  // بدون skipWaiting: النسخة الجديدة بتستنى لحتى المستخدم يكبس "تحديث"
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ASSETS_TO_CACHE.map((url) => new Request(url, { cache: "reload" })))
    )
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "update") {
    self.skipWaiting();
  } else if (event.data === "size" && event.ports[0]) {
    event.waitUntil(
      caches.open(CACHE_NAME)
        .then((cache) => cache.match("./index.html"))
        .then((res) => res.blob())
        .then((blob) => {
          event.ports[0].postMessage((blob.size / 1048576).toFixed(1) + " ميغابايت");
        })
    );
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.open(CACHE_NAME)
      .then((cache) =>
        cache.match(event.request, { ignoreSearch: event.request.mode === "navigate" })
      )
      .then((cached) => cached || fetch(event.request))
  );
});
