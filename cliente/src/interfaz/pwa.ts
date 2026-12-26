// Registro del service worker, instalación y aviso de versión nueva. En desarrollo se desinstala solo.
let pedido: any = null; const oyentes = new Set<() => void>();
const avisar = () => { for (const f of oyentes) f(); };
export const pwa = {
  /** hay una versión publicada más nueva que la que está abierta */
  hayVersionNueva: false,
  get instalable() { return !!pedido; },
  get instalada() { return matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches && !document.fullscreenElement; },
  async instalar(): Promise<boolean> { if (!pedido) return false; pedido.prompt(); const r = await pedido.userChoice; pedido = null; avisar(); return r.outcome === 'accepted'; },
  alCambiar(f: () => void) { oyentes.add(f); return () => { oyentes.delete(f); }; },
};
const codigo = (html: string | Document) => typeof html === 'string' ? html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)?.[1] : html.querySelector<HTMLScriptElement>('script[type=module][src]')?.getAttribute('src') ?? undefined;

/** Con la primera carrera ya cargada, el service worker baja por atrás lo que falte (otros horarios y autos) para poder jugar sin red. */
export function completarSinRed() { const c = (navigator as any).connection; /* con datos del celular no se bajan 25 MB de más */ if (!c?.saveData && c?.type !== 'cellular') navigator.serviceWorker?.controller?.postMessage('completar'); }

export function iniciarPWA() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; avisar(); }); addEventListener('appinstalled', () => { pedido = null; avisar(); });
  if (!('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) { // nada de caché mientras se programa
    navigator.serviceWorker.getRegistrations().then((r) => r.forEach((x) => x.unregister())).catch(() => {}); globalThis.caches?.keys().then((k) => k.filter((n) => n.startsWith('rye-')).forEach((n) => caches.delete(n))).catch(() => {}); return;
  }
  const mio = codigo(document) ?? 'sin-version';
  // La versión sale del nombre con huella del código compilado: cada compilación estrena trabajador y caché.
  navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(mio.replace(/^.*\//, ''))}`, { updateViaCache: 'none' }).catch(() => {});
  let ultima = Date.now();
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || pwa.hayVersionNueva || Date.now() - ultima < 60000) return; ultima = Date.now();
    try { const r = await fetch('/', { cache: 'no-store' }); const otro = r.ok ? codigo(await r.text()) : undefined; if (otro && otro !== mio) { pwa.hayVersionNueva = true; avisar(); } } catch { /* sin conexión */ }
  });
}
