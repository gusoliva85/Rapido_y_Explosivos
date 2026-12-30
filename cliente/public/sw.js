// Service worker. Se registra como /sw.js?v=<huella de la compilación>: versión nueva = trabajador y cachés nuevos.
//  - Página: siempre de la red; la copia guardada solo si no hay conexión. Nunca queda pegada una versión vieja.
//  - /assets/ (nombre con huella): caché directa, son inmutables.
//  - Modelos, mapas, texturas, fuentes: se guardan al usarlos, se sirven al toque y se verifican por atrás una vez por sesión.
const V = new URL(location.href).searchParams.get('v') || '0', CACHE = `rye-${V}`;
const FIJOS = ['/manifest.webmanifest', '/iconos/icono-192.png', '/fuentes/sofia-xc.woff2', '/fuentes/sofia-xc-italica.woff2', '/fuentes/sofia-c.woff2', '/fuentes/bangers.woff2', '/fuentes/sansita-swashed.woff2', '/arte/fondo.webp', '/arte/auto.webp'];
const verificados = new Set();

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE), r = await fetch('/', { cache: 'no-store' }); if (!r.ok) throw new Error('sin página');
  const html = await r.clone().text(); await c.put('/', r);
  const codigo = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  await c.addAll(codigo); await Promise.allSettled(FIJOS.map((u) => c.add(new Request(u, { cache: 'no-cache' })))); await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // Se conserva solo la caché anterior: una pestaña abierta con la versión previa puede terminar su carrera.
  const viejas = (await caches.keys()).filter((n) => n.startsWith('rye-') && n !== CACHE); await Promise.all(viejas.slice(0, -1).map((n) => caches.delete(n))); await self.clients.claim();
})()));

const guardar = async (pedido, r) => { if (r.ok && r.status === 200 && r.type === 'basic') { const copia = r.clone(); try { await (await caches.open(CACHE)).put(pedido, copia); } catch { /* sin lugar: se sigue sin guardar */ } } return r; };
async function pagina(pedido) {
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), 5000);
  try { const r = await fetch(pedido.url, { cache: 'no-cache', signal: corte.signal }); return r.ok && new URL(pedido.url).pathname === '/' ? await guardar('/', r) : r; }
  catch { return (await (await caches.open(CACHE)).match('/')) || (await caches.match('/')) || Response.error(); } finally { clearTimeout(t); }
}
async function recurso(e, inmutable) {
  const pedido = e.request, propia = await (await caches.open(CACHE)).match(pedido);
  if (propia) {
    if (!inmutable && !verificados.has(pedido.url)) { verificados.add(pedido.url); e.waitUntil(fetch(pedido.url, { cache: 'no-cache' }).then((r) => guardar(pedido, r)).catch(() => verificados.delete(pedido.url))); }
    return propia;
  }
  try { const r = await fetch(pedido.url, inmutable ? undefined : { cache: 'no-cache' }); e.waitUntil(guardar(pedido, r.clone())); if (r.ok) { verificados.add(pedido.url); return r; } return (inmutable && (await caches.match(pedido))) || r; }
  catch (err) { const vieja = await caches.match(pedido); if (vieja) return vieja; throw err; }
}
// La página avisa cuando ya cargó una carrera: se completa de a uno lo que falte de recursos.json (lo escribe la compilación).
let completando = null;
async function completar() {
  const c = await caches.open(CACHE), r = await fetch('/recursos.json', { cache: 'no-cache' }); if (!r.ok) return;
  for (const u of await r.json()) if (!(await c.match(u))) { const x = await fetch(u, { cache: 'no-cache' }); if (x.ok) await c.put(u, x); }
}
self.addEventListener('message', (e) => { if (e.data === 'completar') e.waitUntil((completando ??= completar().catch(() => { completando = null; /* sin red o sin lugar: se reintenta en la próxima carrera */ }))); });
self.addEventListener('fetch', (e) => {
  const p = e.request, u = new URL(p.url);
  if (p.method !== 'GET' || u.origin !== location.origin || p.headers.has('range') || u.pathname.startsWith('/api') || u.pathname.startsWith('/ws') || u.pathname === '/sw.js') return;
  if (p.mode === 'navigate') return e.respondWith(pagina(p));
  if (u.pathname.startsWith('/assets/')) return e.respondWith(recurso(e, true));
  if (/^\/(modelos|mapas|texturas|fuentes|arte|iconos|sonidos|musica)\//.test(u.pathname) || /\.(glb|bin|ktx2|webp|png|jpg|json|woff2|mp3|wasm|webmanifest)$/.test(u.pathname)) e.respondWith(recurso(e, false));
});
