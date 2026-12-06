/* 排表助手：離線快取。改了網頁後把版本號加 1，手機就會抓新版。 */
const VERSION = "rota-v50";
const SHELL = ["./", "./index.html", "./firebase-config.js", "./manifest.webmanifest?v=8", "./icons/icon-192.png?v=8", "./icons/icon-512.png?v=8", "./icons/apple-touch-icon.png?v=8"];
const CDN = ["www.gstatic.com"];
const CDN_CACHE = "rota-cdn-1";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== CDN_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    // 自己的檔案：有網路就抓最新版，沒網路用快取
    e.respondWith(fetch(req, { cache: "no-cache" }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("./index.html"))));
  } else if (CDN.includes(url.hostname)) {
    e.respondWith(caches.open(CDN_CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
  // Firebase 資料庫不經過快取
});
