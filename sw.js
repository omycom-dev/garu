// 처음 열 때 모두 받아 두고, 그다음부터는 받아 둔 것으로 바로 엽니다. 새 판은 통째로 받아 둔 뒤 다음에 열 때 바뀝니다.
const V = 'garu-e6626d4bee', CORE = ["./", "about.html", "audio/hot.mp3", "audio/menu.mp3", "audio/play.mp3", "audio/sfx.json", "audio/sfx.mp3", "css/app.css", "css/game.css", "fonts/bagel.woff2", "fonts/jua.woff2", "img/apple-180.png", "img/atlas.webp", "img/icon-192.png", "img/icon-512-mask.png", "img/icon-512.png", "img/logo.webp", "img/qr.svg", "img/rects.js", "img/scene.webp", "img/skins.webp", "js/app.js", "js/art2d.js", "js/audio.js", "js/gfx.js", "js/main.js", "js/meta.js", "js/net.js", "js/shape.js", "js/show.js", "js/sim.js", "js/stage.js", "js/ui.js", "show.json"];
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(V); await Promise.all(CORE.map(async u => { const r = await fetch(new Request(u, { cache: 'no-cache' })); if (!r.ok) throw new Error(u); await c.put(u, r); })); if (!self.registration.active) self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('garu-') && k !== V) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), S = self.registration.scope; if (q.method !== 'GET' || !u.href.startsWith(S) || q.headers.has('range')) return;
  const p = u.href.slice(S.length).split(/[?#]/)[0];
  e.respondWith((async () => {
    const c = await caches.open(V), key = p === '' || p === 'index.html' ? './' : p;
    if (key === 'show.json') { try { const r = await Promise.race([fetch(q, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(() => no(0), 3500))]); if (r.ok) { c.put(key, r.clone()); return r; } } catch (x) {} }
    return (await c.match(key)) || fetch(q);
  })());
});
