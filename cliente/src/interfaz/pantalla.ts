// Pantalla completa, orientación y aviso para girar el teléfono.
export const esTactil = () => matchMedia('(pointer: coarse)').matches;
/** Solo funciona dentro de un gesto del usuario. En iPhone no hay pantalla completa: ahí sirve instalar la app. */
export async function pantallaCompleta(): Promise<boolean> {
  const d = document.documentElement;
  try { if (!document.fullscreenElement) await d.requestFullscreen?.({ navigationUI: 'hide' }); } catch { return false; }
  try { await (screen.orientation as any)?.lock?.('landscape'); } catch { /* en PC o iOS no se puede */ }
  return !!document.fullscreenElement;
}
export async function alternarPantallaCompleta() { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); else await pantallaCompleta(); }
/** Cartel que tapa todo si el teléfono está vertical (lo muestra el CSS). */
export function montarAvisoGiro(raiz: HTMLElement) {
  if (raiz.querySelector('.girar')) return;
  const n = document.createElement('div'); n.className = 'girar'; n.setAttribute('role', 'alert');
  n.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><g class="girar-tel"><rect x="38" y="14" width="44" height="92" fill="#fbf1dc"/><rect x="43" y="23" width="34" height="70" fill="#e2261b"/></g></svg><b>Girá el teléfono</b><span>Esto se corre a lo ancho.</span>';
  raiz.append(n);
}
