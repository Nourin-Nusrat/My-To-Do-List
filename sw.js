/* Cache-first service worker so the app works offline. Bump VERSION when assets change. */
const VERSION = "todo-v1";
const ASSETS = [
  "./", "index.html", "manifest.webmanifest", "icons/icon.svg",
  "css/style.css", "css/extra.css",
  "js/logic.js", "js/utils.js", "js/store.js", "js/sidebar.js", "js/modal.js",
  "js/task.js", "js/habit.js", "js/stats.js", "js/app.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
