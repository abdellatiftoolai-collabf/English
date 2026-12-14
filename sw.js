// Offline support: the app shell is saved on install; audio is saved when played or when "Download all" is used.
const SHELL = "ssbg-shell-v1";
const AUDIO = "ssbg-audio-v1";
const FILES = ["./", "index.html", "data.json", "manifest.webmanifest",
  "fonts/nunito.woff2", "fonts/literata.woff2", "fonts/naskh.woff2",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== SHELL && k !== AUDIO).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const isAudio = url.pathname.includes("/audio-");
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && res.status === 200) {
        const c = await caches.open(isAudio ? AUDIO : SHELL);
        c.put(req, res.clone());
      }
      return res;
    } catch (err) {
      if (req.mode === "navigate") return caches.match("index.html");
      throw err;
    }
  })());
});
