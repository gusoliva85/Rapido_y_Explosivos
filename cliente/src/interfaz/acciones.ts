// Lo que estás haciendo, al lado del auto, con letra de historieta: nombre y puntos en vivo. Al terminar se vuelve un trazo de luz de neón que corre hasta la barra; recién ahí la barra se estira y se enciende.
// La carga real es la de la lógica (con ella se activan los poderes); acá se lleva la DIBUJADA = real - lo que todavía está en los carteles y en el aire.
import type { Accion, EstadoHUD } from '../nucleo/tipos';

interface Ficha { nombre: string; color: string; /** dibujo de 24x24; con relleno en vez de trazo */ d: string; lleno?: boolean; /** dura mientras se hace: los puntos suben de a poco. Las otras se ganan de golpe */ sigue?: boolean }
const FICHAS: Record<Accion, Ficha> = {
  derrape: { nombre: 'DERRAPE', color: '#ff9331', d: 'M8 21C3 15 13 10 8 3M17 21c-5-6 5-11 0-18', sigue: true },
  rebufo: { nombre: 'REBUFO', color: '#5cd2ff', d: 'M2 8h11a3 3 0 1 0-3-3M2 13h16a3 3 0 1 1-3 3M2 18h8', sigue: true },
  salto: { nombre: 'SALTO', color: '#c39bff', d: 'M4 13l8-8 8 8M4 21l8-8 8 8', sigue: true },
  esquive: { nombre: 'ESQUIVE', color: '#58e28c', d: 'M5 22v-5C5 10 17 13 17 5M11.500 9L17 3l5.500 6' },
  pelo: { nombre: '¡POR UN PELO!', color: '#ffe14d', d: 'M13 1L4 14h7l-2 9 10-14h-7z', lleno: true },
  destrozo: { nombre: '¡DESTROZO!', color: '#ff6350', d: 'M12 1l2.600 6.200L20 4l-1.600 6.200L23 12l-4.600 1.800L20 20l-5.400-3.200L12 23l-2.600-6.200L4 20l1.600-6.200L1 12l4.600-1.800L4 4l5.400 3.200z', lleno: true },
  sobrepaso: { nombre: '¡SUBISTE!', color: '#ff9bd2', d: 'M12 22V4M4 12l8-8 8 8' },
};
/** segundos: respiro antes de soltar la pelotita (un contravolante no corta el derrape en dos) y vuelo. Sumados, lo que se atrasa la barra: menos de 0,6 */
const RESPIRO = 0.14, VUELO = 0.46, ESTELA = 26, COLA = 0.62 /* parte del vuelo que ocupa la estela */, PUNTOS = 1000 /* una barra */, ALTO = 3.7, GRANDE = 1.4 /* tamaño del trazo de luz y del destello al llegar (regla 194) */, QUEDA = 2 /* segundos que el cartel sigue a la vista después de terminar */, LUZ = '#63cdff';
interface Cartel { k: Accion; f: Ficha; n: HTMLElement; caja: HTMLElement; nom: Element; pts: Element; estado: 'no' | 'vivo' | 'sale'; /** total ya soltado o cobrado */ enviado: number; /** total al aparecer */ base: number; quieto: number; lugar: number; ve: number; texto: string; llena: boolean; solto: boolean; an: Animation | null }
interface Pelota { monto: number; x: number; y: number; t: number; /** se gastó en el aire: se apaga */ apaga: number }

export class Acciones {
  /** carga dibujada, 0..3 */ nivel = 0;
  /** tramo recién sumado, para pintarlo del color de la acción: desde dónde y cuánto le queda de brillo (1..0) */ nuevoDesde = 0; nuevo = 0; nuevoColor = '';
  alLlegar?: (nivel: number) => void; private puesto = 0; /** los carteles van más chicos en el celular: entre el auto y los botones */ private esc = 1; private luz = document.createElement('canvas');
  private c: Cartel[]; private pelotas: Pelota[] = []; private chispazos: { x: number; y: number; t: number }[] = []; private lienzo: HTMLCanvasElement; private g: CanvasRenderingContext2D; private em = 11; private px = 1; private antes = 0; private col = 11; private piso = -3.2; private limpio = true; private quieto = matchMedia('(prefers-reduced-motion:reduce)');
  /** `punta`: dónde termina la barra (en em, desde el ancla del auto) con esa carga */
  constructor(caja: HTMLElement, private punta: (nivel: number) => [number, number]) {
    const r = document.createElement('div'); r.className = 'h-acc';
    r.innerHTML = (Object.keys(FICHAS) as Accion[]).map((k) => { const f = FICHAS[k]; return `<div style="--k:${f.color}" hidden><p><svg viewBox="0 0 24 24"${f.lleno ? ' class="lleno"' : ''}><path d="${f.d}"/></svg><svg class="letra"><text y="1em"><tspan class="nom">${f.nombre}</tspan><tspan class="pts" dx=".32em"></tspan></text></svg></p></div>`; }).join('');
    this.c = (Object.keys(FICHAS) as Accion[]).map((k, i) => { const n = r.children[i] as HTMLElement; return { k, f: FICHAS[k], n, caja: n.firstElementChild as HTMLElement, nom: n.querySelector('.nom')!, pts: n.querySelector('.pts')!, estado: 'no', enviado: 0, base: 0, quieto: 0, lugar: 0, ve: 0, texto: '', llena: false, solto: false, an: null }; });
    this.lienzo = document.createElement('canvas'); this.lienzo.className = 'h-vuelo'; this.g = this.lienzo.getContext('2d')!; caja.append(r, this.lienzo);
    // resplandor ya dibujado: en cada cuadro sólo se estampa, sin degradés ni desenfoques
    const z = this.luz.width = this.luz.height = 96, q = this.luz.getContext('2d')!, h = q.createRadialGradient(48, 48, 0, 48, 48, 48); for (let i = 0; i <= 10; i++) h.addColorStop(i / 10, `rgba(40,170,255,${(0.8 * (1 - i / 10) ** 2.4).toFixed(3)})`); // cae suave, sin borde: es luz, no un círculo
    q.fillStyle = h; q.fillRect(0, 0, z, z);
  }
  /** `em`: tamaño de letra del bloque del auto, en píxeles */
  medir(em: number, tactil: boolean) { this.em = em; this.px = Math.min(2, devicePixelRatio || 1); this.lienzo.width = Math.ceil(34 * em * this.px); this.lienzo.height = Math.ceil(24 * em * this.px); this.limpio = true; this.esc = tactil ? 0.72 : 1; this.piso = tactil ? -4.4 : -3.2; /* en celular, por encima del freno */ }
  /** suelta todo de una: lo que estaba en el aire ya cuenta como sumado */
  vaciar() { for (const c of this.c) { c.an?.cancel(); c.an = null; c.estado = 'no'; c.n.hidden = true; c.enviado = c.base = -1; } this.pelotas.length = this.chispazos.length = 0; this.nuevo = 0; this.antes = -1; this.pintar(); }

  /** `libre`: em que hay desde el auto hasta el borde derecho, o hasta el mapa */
  actualizar(e: EstadoHUD, dt: number, libre: number) {
    const real = e.energia, A = e.acciones; this.puesto = e.puesto; if (this.antes < 0) { this.nivel = this.antes = real; if (A) for (const c of this.c) c.enviado = c.base = A[c.k].total; }
    const llena = real >= 2.999, completo = Math.floor(real + 1e-6) > Math.floor(this.antes + 1e-6); let retenido = 0; this.col = Math.min(11, Math.max(this.esc < 1 ? 7.6 : 8.5, libre - 19.5 * this.esc));
    if (A) for (const c of this.c) {
      const q = A[c.k]; if (q.total < c.enviado - 1e-6) c.enviado = c.base = q.total; let falta = q.total - c.enviado;
      if ((q.activa || falta > 1e-5) && c.estado !== 'vivo') this.aparece(c);
      if (c.estado === 'vivo') {
        if (q.activa) c.quieto = 0; else c.quieto += dt;
        const meta = (q.total - c.base + (q.activa ? q.previa : 0)) * PUNTOS; c.ve = meta < c.ve ? meta : Math.min(meta, c.ve + Math.max(500, meta / 0.13) * dt); // lo que se gana de golpe también sube rodando
        const fin = c.quieto >= RESPIRO, n = Math.round((fin ? meta : c.ve) / 5) * 5, tope = llena && n < 5, t = tope ? 'BARRA LLENA' : `+${n}`; if (t !== c.texto) { c.texto = t; c.pts.textContent = t; if (tope !== c.llena) { c.llena = tope; c.n.classList.toggle('tope', tope); } }
        // cada barra que se completa se cobra en el momento, sin esperar a que termine: el poder ya se puede usar
        if (falta > 1e-5 && (fin || completo)) { this.soltar(c, falta); c.enviado = q.total; falta = 0; }
        if (fin) this.termina(c);
      }
      retenido += falta;
    }
    for (const p of this.pelotas) retenido += p.monto;
    if (retenido > real) { // gastó mientras volaba: primero se descuenta lo más viejo, lo que ya iba en camino
      let sobra = retenido - real; for (const p of this.pelotas) { const m = Math.min(sobra, p.monto); p.monto -= m; sobra -= m; if (m > 0 && p.monto < 1e-4) p.apaga = Math.max(p.apaga, 1e-3); }
      if (A) for (const c of this.c) { const m = Math.min(sobra, A[c.k].total - c.enviado); if (m > 0) { c.enviado += m; sobra -= m; } } retenido = real;
    }
    for (let i = 0; i < this.pelotas.length; i++) {
      const p = this.pelotas[i]; p.t += dt / VUELO; if (p.apaga) p.apaga += dt / 0.15; if (p.t < 1 && p.apaga < 1) continue; this.pelotas.splice(i--, 1); if (p.apaga) continue;
      retenido -= p.monto; const [x, y] = this.punta(this.nivel); this.chispazos.push({ x, y, t: 0 }); this.brillar(); this.alLlegar?.(this.nivel);
    }
    const meta = Math.max(0, real - retenido); this.nivel = meta <= this.nivel || meta - this.nivel < 0.004 ? meta : this.nivel + (meta - this.nivel) * Math.min(1, dt * 13); if (this.nivel < this.nuevoDesde) this.nuevoDesde = this.nivel;
    this.nuevo = Math.max(0, this.nuevo - dt / 0.75); this.antes = real; this.pintar(dt);
  }
  private brillar() { if (this.nuevo < 0.35) this.nuevoDesde = this.nivel; this.nuevo = 1; this.nuevoColor = LUZ; }
  private aparece(c: Cartel) {
    let l = c.lugar; if (c.estado === 'no') { l = 0; while (this.c.some((o) => o !== c && o.estado !== 'no' && o.lugar === l)) l++; } c.lugar = l; c.estado = 'vivo'; c.base = c.enviado; c.quieto = c.ve = 0; c.solto = false; c.texto = ''; c.n.style.transition = 'none'; if (c.k === 'sobrepaso') c.nom.textContent = `¡SUBISTE AL ${this.puesto}°!`; c.n.hidden = false;
    c.n.style.transform = this.sitio(l); c.an?.cancel(); c.an = this.quieto.matches ? null : c.caja.animate([{ opacity: 0, transform: 'scale(1.9) rotate(5deg)' }, { opacity: 1, transform: 'scale(.92) rotate(-2deg)', offset: 0.55 }, { opacity: 1, transform: 'none' }], { duration: 210, easing: 'ease-out' });
  }
  /** se fue el de un renglón: los de arriba bajan a ocuparlo */
  private bajan(l: number) { for (const o of this.c) if (o.estado !== 'no' && o.lugar > l) { o.lugar--; o.n.style.transition = 'transform .22s ease-out'; o.n.style.transform = this.sitio(o.lugar); } }
  private sitio(l: number) { return `translate(${(this.col / this.esc).toFixed(2)}em,${(this.piso / this.esc - l * ALTO).toFixed(2)}em)`; }
  private soltar(c: Cartel, monto: number) { c.solto = true; if (this.quieto.matches) { this.brillar(); this.alLlegar?.(this.nivel); return; } this.pelotas.push({ monto, x: this.col + 3 * this.esc, y: this.piso - (c.lugar * ALTO - 1.6) * this.esc, t: 0, apaga: 0 }); }
  private termina(c: Cartel) {
    c.estado = 'sale'; c.an?.cancel(); const suave = this.quieto.matches, listo = () => { if (c.estado === 'sale') { c.estado = 'no'; c.n.hidden = true; c.an = null; this.bajan(c.lugar); } };
    // sumó: la pelotita sale enseguida, pero el cartel queda quieto con el total para poder leerlo. Lo que pase mientras tanto sale arriba. No sumó: se desvanece
    c.an = !c.solto || suave ? c.caja.animate([{ opacity: 1 }, { opacity: 0 }], { duration: suave && c.solto ? QUEDA * 1000 : 260, easing: suave ? 'steps(1,end)' : 'ease-in', fill: 'forwards' })
      : c.caja.animate([{ opacity: 1, transform: 'scale(1.12)' }, { opacity: 1, transform: 'none', offset: 0.1 }, { opacity: 1, transform: 'none', offset: 0.88 }, { opacity: 0, transform: 'scale(.9)' }], { duration: QUEDA * 1000, fill: 'forwards' });
    c.an.onfinish = listo;
  }
  /** curva de la pelotita: se abre hacia afuera y se clava en la punta de la barra */
  private lugar(p: Pelota, t: number, fx: number, fy: number): [number, number] { const u = Math.max(0, Math.min(1, t)), k = Math.pow(u, 1.45), a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k; return [a * p.x + b * (p.x + 2.5) + c * fx, a * p.y + b * (fy + 2.4) + c * fy]; }
  private pintar(dt = 0) {
    const g = this.g, L = this.lienzo; if (!this.pelotas.length && !this.chispazos.length) { if (!this.limpio) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, L.width, L.height); this.limpio = true; } return; }
    this.limpio = false; const k = this.em * this.px; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, L.width, L.height); g.setTransform(k, 0, 0, k, 11 * k, 15 * k); g.lineCap = g.lineJoin = 'round'; const [fx, fy] = this.punta(this.nivel);
    for (const p of this.pelotas) {
      const v = 1 - p.apaga, q: [number, number][] = []; for (let i = 0; i <= ESTELA; i++) q.push(this.lugar(p, p.t - (i / ESTELA) * COLA, fx, fy));
      // tubo de neón: resplandor ancho y suave, y adentro trazos cada vez más finos y más blancos. Se afina en las dos puntas: no hay cabeza ni bola
      const an = (i: number) => Math.sin(Math.PI * Math.min(1, ((i + 0.6) / ESTELA) * 3) / 2) * (1 - i / ESTELA) ** 1.1;
      for (let i = 0; i < ESTELA; i++) { const R = (0.9 + 2.9 * an(i)) * GRANDE; g.globalAlpha = 0.42 * v * an(i); g.drawImage(this.luz, q[i][0] - R, q[i][1] - R, 2 * R, 2 * R); }
      for (const [color, w, op] of [['#0f9bff', 0.85, 0.5], ['#5fd2ff', 0.52, 0.9], ['#ffffff', 0.27, 1]] as const) { // cinta de una pieza: bordes lisos y un solo relleno por capa
        g.fillStyle = color; g.globalAlpha = op * v; g.beginPath(); for (const s of [1, -1]) for (let k = 0; k <= ESTELA; k++) { const i = s > 0 ? k : ESTELA - k, a = q[Math.max(0, i - 1)], b = q[Math.min(ESTELA, i + 1)], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, f = (w * GRANDE * an(i) * s) / l; g.lineTo(q[i][0] + (b[1] - a[1]) * f, q[i][1] + (a[0] - b[0]) * f); } g.closePath(); g.fill(); }
    }
    for (let i = 0; i < this.chispazos.length; i++) { const c = this.chispazos[i]; c.t += dt / 0.38; if (c.t >= 1) { this.chispazos.splice(i--, 1); continue; } const R = (2.2 + 2.6 * c.t) * GRANDE; g.globalAlpha = (1 - c.t) ** 1.5; g.drawImage(this.luz, c.x - R * 1.5, c.y - R * 0.75, R * 3, R * 1.5); g.drawImage(this.luz, c.x - R * 0.6, c.y - R * 0.6, R * 1.2, R * 1.2); }
    g.globalAlpha = 1;
  }
}
