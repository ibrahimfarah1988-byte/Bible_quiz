// مهم: غيّر رقم النسخة (v2 ← v3 ...) كل مرة تعدّل فيها index.html أو أي ملف تاني
const CACHE_PREFIX = "quiz-game-";
const CACHE_NAME = CACHE_PREFIX + "v24";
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
      // index.html ضروري، والباقي إذا نقص ملف منه ما بيوقّف التحديث
      Promise.all(ASSETS_TO_CACHE.map((url) => {
        const added = cache.add(new Request(url, { cache: "reload" }));
        return url === "./index.html" ? added : added.catch(() => {});
      }))
    )
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "update") {
    self.skipWaiting();
  } else if ((event.data === "size" || event.data === "info") && event.ports[0]) {
    event.waitUntil(
      caches.open(CACHE_NAME)
        .then((cache) => cache.match("./index.html"))
        .then((res) => res.blob())
        .then((blob) => blob.text().then((html) => {
          const size = (blob.size / 1048576).toFixed(1) + " ميغابايت";
          // وصف التحديث بينقرأ من UPDATE_NOTES الموجودة في index.html الجديد
          const block = html.match(/var UPDATE_NOTES = \[([\s\S]*?)\];/);
          const notes = block ? (block[1].match(/"[^"\n]*"/g) || []).map((t) => t.slice(1, -1)) : [];
          if (event.data === "info") {
            event.ports[0].postMessage({ size, notes });
          } else {
            // للنسخ القديمة اللي بتعرض سطر واحد
            event.ports[0].postMessage(size + (notes.length ? "، الجديد: " + notes.join("، و") : ""));
          }
        }))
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
