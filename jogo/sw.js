// Deixa o jogo abrir sem internet: usa sempre a versão da rede e, se ela não vier, a última que chegou.
const CAIXA = 'mandato';
// na primeira visita guarda tudo; a lista de arquivos vem do próprio index.html
async function guardaTudo() {
  const c = await caches.open(CAIXA), html = await (await fetch('./')).text(), l = [...html.matchAll(/<link rel="(?:modulepreload|preload|stylesheet|manifest|apple-touch-icon)" href="([^"]+)"/g)].map(m => m[1].replace(/&amp;/g, '&'));
  await Promise.allSettled(['./', 'tela.js', ...l].map(async f => { const r = await fetch(f, /^https?:/.test(f) ? { mode: 'no-cors' } : undefined); if (r.ok || r.type === 'opaque') await c.put(f, r); }));
}
async function rede(q) {
  const c = await caches.open(CAIXA); try { const r = await fetch(q); if (r.ok || r.type === 'opaque') c.put(q, r.clone()).catch(() => { }); return r; } catch (e) { const r = await c.match(q, { ignoreSearch: true, ignoreVary: true }); if (r) return r; throw e; }
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(guardaTudo()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith('http')) e.respondWith(rede(e.request)); });
