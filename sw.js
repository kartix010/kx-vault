const CACHE = "kx-vault-v1";
const SHELL = ["./", "./index.html", "./manifest.json", "./js/config.js", "./js/auth.js", "./js/storage.js", "./js/editor.js", "./js/app.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = e.request.url;
  if (url.includes("supabase.co") || url.includes("cloudinary.com")) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
