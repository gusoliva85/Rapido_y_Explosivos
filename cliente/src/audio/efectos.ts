// Recetas de efectos. Cada una devuelve variantes; cada variante, 1 o 2 canales a FS.
import { FS, TAU, azar, cerrarBucle, curva, escalar, filtrar, golpe, granos, hz, marron, modos, pico, reverb, ruido, saturar, sierra, sumar, terminar, tono, vacio } from './dsp.ts';
import type { Azar } from './dsp.ts';

export type Onda = Float32Array;
/** Metal genérico: placa inarmónica. */
const chapa = (seg: number, f: number, t60: number, r: Azar, n = 14) => modos(seg, Array.from({ length: n }, (_, i) => [f * (1 + i * 0.73 + r() * 0.5) ** 1.15, (0.6 + r() * 0.4) / (1 + i * 0.25), t60 / (1 + i * 0.22)] as const), r);
const mezclarSala = (seco: Onda[], seg: number, t60: number, brillo: number, cuanto: number, previo?: number) => { const [L, R] = reverb(seco, seg, t60, brillo, previo), k = (cuanto * Math.max(...seco.map(pico))) / Math.max(pico(L), pico(R), 1e-6); escalar(L, k); escalar(R, k); sumar(L, seco[0]); sumar(R, seco[1] ?? seco[0]); return [L, R]; };

function explosion(semilla: number, g: { seg: number; cuerpo: number; grave: number; cola: number; cascotes: number; dobles: [number, number][] }) {
  const r = azar(semilla), sub = vacio(g.seg), lados: Onda[] = [];
  // subgrave común a los dos lados: caída de tono, con armónicos para que exista en parlantes de celular
  for (const [t, a] of g.dobles) { const s = curva(tono(1.9 * g.grave, (x) => 27 + 95 * Math.exp(-x * 9 / g.grave) + 40 * Math.exp(-x * 60)), golpe(0.003, 0.42 * g.grave)); sumar(sub, saturar(s, 2.2), a, t); }
  for (let c = 0; c < 2; c++) {
    const x = vacio(g.seg);
    for (const [t, a] of g.dobles) {
      const chas = curva(filtrar(ruido(0.09, r), 'hp', 1800), golpe(0.0004, 0.014)); sumar(x, chas, 0.9 * a, t); // frente de onda
      const c1 = curva(filtrar(ruido(g.cuerpo * 5, r), 'lp', (s) => 170 + 6200 * Math.exp(-s * 7.5 / g.cuerpo) + 900 * Math.exp(-s * 1.8 / g.cuerpo), 0.8), (s) => golpe(0.004, g.cuerpo)(s) * 0.8 + 0.35 * Math.exp(-s * 24)); sumar(x, saturar(escalar(c1, 7), 1.8), 1.25 * a, t);
      const bola = curva(filtrar(ruido(g.cuerpo * 3, r), 'bp', (s) => 240 + 500 * Math.exp(-s * 5), 0.8), golpe(0.03, g.cuerpo * 0.8)); sumar(x, saturar(escalar(bola, 5), 1.6), 0.8 * a, t + 0.03); // bola de fuego
    }
    let m = 1, obj = 1; const ret = filtrar(marron(g.seg, r), 'lp', 150, 0.8); for (let i = 0; i < ret.length; i++) { if (i % 2600 === 0) obj = 0.35 + r() * 0.9; m += (obj - m) * 0.0006; const s = i / FS; ret[i] *= m * Math.min(1, s * 12) * Math.exp(-s / g.cola); } sumar(x, ret, 2.4 / Math.max(0.2, pico(ret)) * 0.24);
    if (g.cascotes) sumar(x, granos(g.seg, r, (s) => 130 * g.cascotes * Math.exp(-s * 1.5) * Math.min(1, s * 5), (s) => [r() < 0.25 ? 180 + r() * 400 : 900 + r() * r() * 5200, 0.004 + r() * 0.016, (0.1 + r() * r() * 0.55) * Math.exp(-s * 0.5)], 3), 0.6);
    sumar(x, sub, 0.8); lados.push(x);
  }
  const s = mezclarSala(lados, g.seg, g.cola * 1.5, 1500, 0.34, 0.03); for (const x of s) saturar(escalar(x, 0.75), 1.5); return terminar(s, 0.92, 0.0003, g.seg * 0.3);
}
function derrumbe(semilla: number) {
  const r = azar(semilla), seg = 5.2, lados: Onda[] = []; const golpes = Array.from({ length: 11 }, (_, i) => [0.05 + i * 0.27 + r() * 0.2, (0.5 + r() * 0.5) * (i > 6 && i < 9 ? 1.4 : 1)]);
  for (let c = 0; c < 2; c++) {
    const x = vacio(seg), ret = curva(filtrar(marron(seg, r), 'lp', 220), (t) => Math.min(1, t * 2.5) * Math.exp(-Math.max(0, t - 2.4) * 1.5)); sumar(x, ret, 1.2 / pico(ret));
    for (const [t, a] of golpes) { sumar(x, saturar(curva(tono(0.7, (s) => 34 + 70 * Math.exp(-s * 22)), golpe(0.003, 0.14)), 2), 0.55 * a, t); sumar(x, curva(filtrar(ruido(0.6, r), 'lp', (s) => 260 + 2600 * Math.exp(-s * 16)), golpe(0.002, 0.1)), 1.2 * a, t); }
    sumar(x, granos(seg, r, (t) => (t < 2.9 ? 230 : 230 * Math.exp(-(t - 2.9) * 2.2)) * Math.min(1, t * 3 + 0.2), (t) => [240 + r() * r() * 3600, 0.005 + r() * 0.03, (0.12 + r() * r() * 0.8) * (t < 3 ? 1 : 0.6)], 2.2), 1.3);
    sumar(x, curva(filtrar(ruido(seg, r), 'bp', 1500, 0.5), (t) => Math.min(1, t) * 0.12 * Math.exp(-Math.max(0, t - 2.6) * 1.1))); lados.push(x); // polvo
  }
  return terminar(mezclarSala(lados, seg, 1.8, 1800, 0.25), 0.88, 0.002, 1);
}
/** Respaldo de choques y fierros si no bajan las grabaciones: un golpe grave y opaco. Nada de chapa sintética: era la "lata de sardina". */
const golpeSeco = (s: number, seg = 1.2) => explosion(s, { seg, cuerpo: 0.09, grave: 0.5, cola: 0.25, cascotes: 1.2, dobles: [[0, 1]] });
const vidrio = (s: number) => { const r = azar(s), l: Onda[] = []; for (let c = 0; c < 2; c++) { const x = vacio(1.7); sumar(x, curva(filtrar(ruido(0.25, r), 'hp', 2600), golpe(0.0005, 0.035)), 1.1); for (let t = 0; t < 1.3;) { const f = 2300 + r() * 6500; sumar(x, modos(0.22, [[f, 1, 0.13], [f * 1.51, 0.6, 0.09], [f * 2.31, 0.35, 0.05]], r), (0.05 + r() * 0.24) * Math.exp(-t * 2.2), t); t += (0.003 + r() * 0.03) * (1 + t * 2.4); } l.push(x); } return terminar(mezclarSala(l, 1.9, 0.7, 7000, 0.16), 0.75, 0.0004, 0.4); };
/** Goma contra asfalto: chirrido con vibración irregular, sin tono fijo. */
function goma(seg: number, r: Azar, f0: number) {
  const y = vacio(seg), pend = vacio(seg); let e = 0, obj = 0.6; for (let i = 0; i < pend.length; i++) { if (r() < 0.0006) obj = 0.25 + r() * 0.75; e += (obj - e) * 0.0012; pend[i] = e; }
  for (const [k, g] of [[1, 0.6], [1.17, 0.5], [1.43, 0.42], [1.93, 0.3]] as const) { // cuatro cubiertas: cada una se pega y se suelta a su manera
    let dz = 0, obj2 = 0, tem = 0; const x = sierra(seg, () => { if (r() < 0.0009) obj2 = r() * 2 - 1; dz += (obj2 - dz) * 0.0016; tem += ((r() - 0.5) * 2 - tem) * 0.05; return f0 * k * (1 + 0.13 * dz + 0.55 * tem); }, r());
    filtrar(x, 'bp', f0 * k * 1.25, 1.6); let a = 0.5, ao = 0.5; for (let i = 0; i < x.length; i++) { if (r() < 0.0008) ao = r(); a += (ao - a) * 0.002; x[i] *= a; } sumar(y, x, g);
  }
  sumar(y, filtrar(ruido(seg, r), 'bp', f0 * 1.9, 0.9), 0.42); sumar(y, filtrar(ruido(seg, r), 'lp', 240), 0.4); for (let i = 0; i < y.length; i++) y[i] *= 0.45 + 0.7 * pend[i]; return y;
}
const raspado = (seg: number, r: Azar) => { const base = ruido(seg, r); let e = 0; for (let i = 0; i < base.length; i++) { if (r() < 0.004) e = 0.5 + r(); e *= 0.9975; base[i] *= 0.25 + e; } const x = vacio(seg); for (const [f, q, g] of [[520, 7, 0.7], [1180, 11, 0.9], [1930, 14, 0.8], [3100, 12, 0.6], [4700, 8, 0.4]] as const) sumar(x, filtrar(base.slice(), 'bp', f, q), g * 2); sumar(x, filtrar(base, 'hp', 2500), 0.25); return saturar(x, 1.2); };
const sirenaTono = (t: number) => { const c = t % 1.55; return c < 0.95 ? 620 + 830 * (c / 0.95) ** 0.7 : 1450 - 830 * ((c - 0.95) / 0.6); };
/** Notas cortas de interfaz: campana suave de FM. */
const campana = (seg: number, f: number, dura: number, ind = 1.6, rel = 3.01) => { const x = vacio(seg); for (let i = 0; i < x.length; i++) { const t = i / FS, e = Math.exp(-t / dura); x[i] = Math.sin(TAU * f * t + ind * e * e * Math.sin(TAU * f * rel * t)) * e * Math.min(1, t * 700, (seg - t) * 12); } return x; };
/** Metal de película: acorde grave y sucio que crece y muerde. */
function braam(seg: number, notas: number[], r: Azar) { const l: Onda[] = []; for (let c = 0; c < 2; c++) { const x = vacio(seg); for (const m of notas) for (let v = 0; v < 3; v++) { const f = hz(m) * (1 + (r() - 0.5) * 0.009); sumar(x, sierra(seg, (t) => f * (1 - 0.02 * Math.exp(-t * 14)), r()), 0.3); } filtrar(x, 'lp', (t) => 160 + 3300 * Math.min(1, t * 9) * Math.exp(-t * 1.6), 1.1); curva(x, (t) => Math.min(1, t * 35) * Math.exp(-t * 1.25)); l.push(saturar(x, 2.4)); } return l; }
const cuerda = (seg: number, notas: [number, number, number][], onda: (seg: number, f: number) => Onda) => { const x = vacio(seg); for (const [t, m, d] of notas) sumar(x, curva(onda(d * 2.2, hz(m)), (s) => Math.min(1, s * 160) * (s < d ? 1 : Math.exp(-(s - d) * 14)) * (0.75 + 0.25 * Math.exp(-s * 9))), 0.35, t); return x; };
const lamina = (seg: number, f: number) => { const x = vacio(seg); for (let h = 1; h < 26 && f * h < 9000; h++) { const g = (0.35 + 1.2 * Math.exp(-(((f * h - 900) / 700) ** 2)) + 0.7 * Math.exp(-(((f * h - 2700) / 900) ** 2))) / h ** 0.75, w = (TAU * f * h) / FS; for (let i = 0; i < x.length; i++) x[i] += Math.sin(w * i + h * h) * g + (h < 13 ? Math.sin(2.004 * w * i + h) * g * 0.35 : 0); } return escalar(x, 0.3); };

export const RECETAS: Record<string, () => Onda[][]> = {
  explosion: () => [11, 12, 13].map((s) => explosion(s, { seg: 3.4, cuerpo: 0.3, grave: 1, cola: 0.8, cascotes: 0.8, dobles: s === 12 ? [[0, 1], [0.11, 0.6]] : [[0, 1]] })),
  explosion_grande: () => [21, 22].map((s) => explosion(s, { seg: 6.5, cuerpo: 0.62, grave: 1.7, cola: 1.7, cascotes: 1.3, dobles: [[0, 0.75], [0.16, 1], [0.52, 0.55]] })),
  derrumbe: () => [derrumbe(31), derrumbe(32)],
  metal: () => [41, 42].map((s) => golpeSeco(s, 1.6)), vidrio: () => [51, 52].map(vidrio), golpe: () => [61, 62].map((s) => golpeSeco(s)),
  choque_leve: () => RECETAS.golpe(), choque_medio: () => RECETAS.golpe(), choque_fuerte: () => RECETAS.metal(), pared_leve: () => RECETAS.golpe(), pared_media: () => RECETAS.golpe(), pared_fuerte: () => RECETAS.golpe(), // respaldo por si no bajan las grabaciones
  bocina_barco: () => { const r = azar(71), x = vacio(3.4); for (const [f, g] of [[82.4, 1], [123.6, 0.8], [98.2, 0.45]] as const) for (let v = 0; v < 2; v++) sumar(x, sierra(3.4, (t) => f * (1 + v * 0.004) * (1 - 0.05 * Math.exp(-t * 7)), r()), g * 0.4); sumar(x, filtrar(ruido(3.4, r), 'bp', 700, 0.7), 0.12); filtrar(x, 'lp', 1100, 0.9); saturar(x, 1.8); curva(x, (t) => Math.min(1, t * 6) * (t < 2.6 ? 1 : Math.exp(-(t - 2.6) * 9))); return [terminar(mezclarSala([x], 6.5, 3, 1400, 0.5, 0.06), 0.8, 0.01, 1.6)]; },
  sirena: () => { const x = tono(4.65, sirenaTono, (p) => Math.tanh(3 * Math.sin(TAU * p)) + 0.3 * Math.sin(2 * TAU * p)); filtrar(x, 'bp', 1250, 0.8); saturar(x, 1.5); curva(x, (t) => Math.min(1, t * 12, (4.65 - t) * 3)); return [terminar(mezclarSala([x], 5.6, 1.1, 3500, 0.25), 0.55, 0.01, 0.7)]; },
  helicoptero: () => { const r = azar(81), seg = 4.4, x = vacio(seg); for (let t = 0; t < seg - 0.1; t += 0.0857 + (r() - 0.5) * 0.002) { sumar(x, saturar(curva(tono(0.13, (s) => 48 + 110 * Math.exp(-s * 45)), golpe(0.004, 0.024)), 2), 0.9, t); sumar(x, curva(filtrar(ruido(0.09, r), 'bp', 480, 0.8), golpe(0.006, 0.018)), 1.1, t); } sumar(x, filtrar(sierra(seg, (t) => 780 + 8 * Math.sin(t * 5)), 'bp', 1560, 3), 0.06); sumar(x, filtrar(ruido(seg, r), 'bp', 3000, 0.7), 0.07); curva(x, (t) => Math.min(1, t * 4, (seg - t) * 1.4)); return [terminar(mezclarSala([x], seg + 0.8, 0.9, 2500, 0.15), 0.75, 0.01, 0.8)]; },
  agua: () => [91, 92].map((s) => { const r = azar(s), l: Onda[] = []; for (let c = 0; c < 2; c++) { const x = vacio(3); sumar(x, curva(filtrar(ruido(3, r), 'lp', (t) => 500 + 5200 * Math.exp(-t * 2.4), 0.6), (t) => Math.min(1, t * 45) * (0.8 * Math.exp(-t * 3.6) + 0.35 * Math.exp(-((t - 0.95) ** 2) * 7)))); sumar(x, saturar(curva(tono(0.8, (t) => 38 + 65 * Math.exp(-t * 15)), golpe(0.006, 0.16)), 2), 0.7); sumar(x, granos(3, r, (t) => 260 * Math.min(1, t * 3) * Math.exp(-t * 1.1), () => [700 + r() * 3600, 0.002 + r() * 0.006, 0.08 + r() * 0.22], 9), 0.8, 0.1); for (let i = 0; i < 26; i++) { const f = 260 + r() * 700; sumar(x, curva(tono(0.09, (t) => f * (1 + t * 7)), golpe(0.003, 0.02)), 0.14 * r(), 0.25 + r() * 1.9); } l.push(x); } return terminar(mezclarSala(l, 3.2, 1, 5000, 0.15), 0.82, 0.002, 0.7); }),
  onda: () => { const r = azar(101), l: Onda[] = []; for (let c = 0; c < 2; c++) { const x = curva(filtrar(ruido(1.5, r), 'bp', (t) => 170 + 2300 * Math.exp(-(((t - 0.16) / 0.13) ** 2)), 0.9), (t) => Math.min(1, t * 7) * Math.exp(-Math.max(0, t - 0.16) * 5)); escalar(x, 1.6); sumar(x, saturar(curva(tono(1.2, (t) => 30 + 55 * Math.exp(-t * 7)), golpe(0.03, 0.22)), 2), 0.9, 0.1); l.push(x); } return [terminar(l, 0.85, 0.004, 0.4)]; },
  derrape: () => [111, 112].map((s) => { const r = azar(s), x = goma(1, r, 640 + r() * 190); curva(x, (t) => Math.min(1, t * 18) * Math.exp(-Math.max(0, t - 0.35) * 5)); return terminar([x], 0.6, 0.004, 0.2); }),
  raspon: () => [121, 122].map((s) => { const x = raspado(0.9, azar(s)); curva(x, (t) => Math.min(1, t * 60) * Math.exp(-t * 4.2)); return terminar([x], 0.7, 0.002, 0.2); }),
  salto: () => { const r = azar(131), x = curva(filtrar(ruido(0.8, r), 'bp', (t) => 350 + 1900 * t, 1), (t) => Math.sin(Math.min(1, t / 0.75) * Math.PI) ** 1.5); sumar(x, curva(tono(0.25, (t) => 90 + 130 * t), golpe(0.01, 0.06)), 0.5); return [terminar([x], 0.5, 0.004, 0.1)]; },
  aterrizaje: () => [141, 142].map((s) => { const r = azar(s), x = vacio(1); sumar(x, saturar(curva(tono(0.5, (t) => 38 + 80 * Math.exp(-t * 26)), golpe(0.002, 0.1)), 2.4), 1); sumar(x, curva(filtrar(ruido(0.4, r), 'lp', (t) => 300 + 2600 * Math.exp(-t * 28)), golpe(0.001, 0.05)), 2.6); sumar(x, curva(goma(0.35, r, 800), (t) => Math.min(1, t * 60) * Math.exp(-t * 13)), 0.4, 0.03); sumar(x, saturar(curva(tono(0.3, (t) => 45 + 40 * Math.exp(-t * 26)), golpe(0.002, 0.06)), 2), 0.35, 0.17); return terminar([x], 0.85, 0.0005, 0.25); }),
  energia_llena: () => { const x = vacio(1.4); [62, 69, 74, 81].forEach((m, i) => sumar(x, campana(1.1, hz(m), 0.26, 1.2, 2.005), 0.45, i * 0.055)); sumar(x, curva(filtrar(sierra(0.3, (t) => 180 + 1900 * t * 3), 'lp', 3200, 2), (t) => t * 3.3 * Math.min(1, (0.3 - t) * 30)), 0.18); return [terminar(mezclarSala([x], 1.6, 1, 6500, 0.3), 0.6, 0.002, 0.4)]; },
  detonar: () => [terminar([saturar(curva(tono(0.8, (t) => 42 + 30 * Math.exp(-t * 14)), golpe(0.006, 0.16)), 1.6)], 0.8, 0.002, 0.2)],
  terremoto: () => { const r = azar(177), x = vacio(3); sumar(x, saturar(curva(tono(2.6, (t) => 27 + 60 * Math.exp(-t * 5)), golpe(0.004, 0.75)), 2.6), 1); sumar(x, curva(filtrar(marron(2.8, r), 'lp', (t) => 90 + 500 * Math.exp(-t * 3)), (t) => Math.min(1, t * 50) * Math.exp(-t * 1.5) * (0.7 + 0.3 * Math.sin(t * 52))), 1.6); sumar(x, curva(filtrar(ruido(0.5, r), 'lp', (t) => 250 + 3800 * Math.exp(-t * 18)), golpe(0.001, 0.09)), 1.2); return [terminar([x], 0.95, 0.0005, 0.6)]; },
  super: () => { const r = azar(161), l = braam(3.6, [26, 38, 45, 50], r); for (const x of l) { sumar(x, saturar(curva(tono(2.4, (t) => 28 + 120 * Math.exp(-t * 6)), golpe(0.004, 0.6)), 2), 0.9); sumar(x, curva(filtrar(ruido(1.2, r), 'lp', (t) => 300 + 7000 * Math.exp(-t * 11)), golpe(0.001, 0.12)), 0.9); } return [terminar(mezclarSala(l, 4.4, 2.6, 3000, 0.35), 0.92, 0.0005, 1.2)]; },
  aviso: () => { const x = vacio(0.42); for (const t of [0, 0.13]) sumar(x, campana(0.28, 1244.5, 0.06, 2.2, 2), 0.6, t); return [terminar([x], 0.5, 0.001, 0.08)]; },
  cuenta: () => { const x = campana(0.5, 587.3, 0.13, 2.4, 2); sumar(x, curva(tono(0.3, (t) => 55 + 90 * Math.exp(-t * 40)), golpe(0.002, 0.07)), 0.9); return [terminar(mezclarSala([x], 0.8, 0.7, 4000, 0.2), 0.7, 0.0008, 0.2)]; },
  largada: () => { const r = azar(171), x = vacio(1.6); for (const m of [74, 81, 86]) sumar(x, campana(1.4, hz(m), 0.36, 2.4, 2), 0.4); sumar(x, saturar(curva(tono(1, (t) => 40 + 130 * Math.exp(-t * 20)), golpe(0.002, 0.24)), 2), 0.9); sumar(x, curva(filtrar(ruido(1, r), 'hp', 3200), golpe(0.002, 0.18)), 0.32); return [terminar(mezclarSala([x], 2.2, 1.6, 5000, 0.3), 0.88, 0.0006, 0.6)]; },
  vuelta: () => { const x = vacio(1); [74, 81].forEach((m, i) => sumar(x, campana(0.8, hz(m), 0.2, 1.8, 2), 0.5, i * 0.11)); return [terminar(mezclarSala([x], 1.2, 0.9, 5500, 0.25), 0.6, 0.001, 0.3)]; },
  eliminado: () => { const l = braam(1.7, [38, 39, 44], azar(181)); for (const x of l) sumar(x, saturar(curva(tono(1, (t) => 150 * Math.exp(-t * 3.4) + 28), golpe(0.004, 0.3)), 2), 0.8); return [terminar(mezclarSala(l, 2.3, 1.4, 2500, 0.25), 0.82, 0.001, 0.7)]; },
  victoria: () => { // cadencia de tango: chan... chan
    const s = 3.6, x = cuerda(s, [[0, 69, 0.12], [0.16, 73, 0.12], [0.32, 76, 0.12], [0.48, 81, 0.3], [0.48, 73, 0.3], [0.48, 64, 0.3], [0.96, 79, 0.16], [0.96, 73, 0.16], [0.96, 57, 0.16], [1.28, 81, 0.7], [1.28, 78, 0.7], [1.28, 74, 0.7], [1.28, 62, 0.7], [1.28, 50, 0.7]], lamina), r = azar(191);
    for (const [t, a] of [[0.48, 0.7], [0.96, 0.6], [1.28, 1]]) { sumar(x, saturar(curva(tono(0.8, (q) => 42 + 100 * Math.exp(-q * 28)), golpe(0.002, 0.16)), 2), 0.6 * a, t); sumar(x, curva(filtrar(ruido(1.6, r), 'hp', 4200), golpe(0.002, 0.3)), 0.16 * a, t); } return [terminar(mezclarSala([x], 4.4, 2, 5000, 0.32), 0.82, 0.002, 1)]; },
  derrota: () => { const x = cuerda(3.4, [[0, 69, 0.3], [0, 62, 0.3], [0.42, 68, 0.3], [0.42, 62, 0.3], [0.84, 67, 0.3], [0.84, 58, 0.3], [1.26, 65, 1.1], [1.26, 57, 1.1], [1.26, 50, 1.1]], lamina); sumar(x, saturar(curva(tono(1.4, (q) => 36 + 60 * Math.exp(-q * 18)), golpe(0.003, 0.35)), 2), 0.6, 1.26); return [terminar(mezclarSala([x], 4.2, 2.2, 2600, 0.35), 0.7, 0.003, 1.1)]; },
  menu_mover: () => { const x = campana(0.12, 880, 0.018, 1.2, 1.5); sumar(x, curva(filtrar(ruido(0.03, azar(201)), 'bp', 3200, 1.5), golpe(0.0004, 0.004)), 0.6); return [terminar([x], 0.32, 0.0006, 0.03)]; },
  menu_ok: () => { const x = vacio(0.5); sumar(x, campana(0.35, hz(74), 0.07, 1.6, 2), 0.6); sumar(x, campana(0.4, hz(81), 0.1, 1.6, 2), 0.6, 0.06); sumar(x, curva(tono(0.2, (t) => 60 + 100 * Math.exp(-t * 45)), golpe(0.002, 0.045)), 0.7); return [terminar([x], 0.5, 0.0008, 0.1)]; },
  menu_atras: () => { const x = vacio(0.4); sumar(x, campana(0.3, hz(74), 0.05, 1.4, 2), 0.5); sumar(x, campana(0.3, hz(67), 0.08, 1.4, 2), 0.6, 0.06); return [terminar([x], 0.42, 0.0008, 0.1)]; },
  // ---- internos: cambios, turbo y escape
  cambio: () => [211, 212].map((s) => { const r = azar(s), x = vacio(0.22); sumar(x, saturar(curva(tono(0.2, (t) => 60 + 90 * Math.exp(-t * 60)), golpe(0.001, 0.03)), 2), 0.8); sumar(x, chapa(0.15, 700 + r() * 200, 0.07, r, 7), 0.1); sumar(x, curva(filtrar(ruido(0.12, r), 'bp', 1800, 1), golpe(0.001, 0.016)), 0.7); return terminar([x], 0.6, 0.0005, 0.05); }),
  /** bombo de murga: parche flojo que baja de tono, el palo y una fila entera que no pega justo a la vez */
  bombo: () => [231, 232, 233].map((s) => { const r = azar(s), x = vacio(0.75); for (let i = 0; i < 4; i++) { const f = 52 + r() * 16, t = i * 0.009 + r() * 0.012; sumar(x, curva(tono(0.6, (u) => f + 75 * Math.exp(-u * 32)), golpe(0.002, 0.13)), i ? 0.45 : 0.9, t); sumar(x, curva(filtrar(ruido(0.07, r), 'bp', 700 + r() * 500, 1.2), golpe(0.0006, 0.014)), 0.35, t); } saturar(x, 1.6); return terminar(mezclarSala([x], 0.5, 0.25, 1800, 0.2), 0.8, 0.0006, 0.2); }),
  petardo: () => [221, 222, 223, 224].map((s) => { const r = azar(s), x = vacio(0.42); sumar(x, curva(filtrar(ruido(0.35, r), 'lp', (t) => 350 + 4200 * Math.exp(-t * 45)), golpe(0.0006, 0.028)), 2); sumar(x, curva(tono(0.25, (t) => 85 + 110 * Math.exp(-t * 45)), golpe(0.001, 0.038)), 0.9); sumar(x, filtrar(x.slice(), 'bp', 480, 3), 0.7); saturar(x, 2.2); return terminar(mezclarSala([x], 0.55, 0.35, 3000, 0.15), 0.75, 0.0004, 0.12); }),
  soplido: () => [231, 232].map((s) => { const r = azar(s), x = curva(filtrar(ruido(0.65, r), 'bp', (t) => 1500 + 4200 * Math.exp(-t * 6), 1.3), (t) => Math.min(1, t * 70) * Math.exp(-t * 6.5) * (0.72 + 0.28 * Math.sin(TAU * 27 * t * (1 - t * 0.5)))); return terminar([x], 0.5, 0.002, 0.15); }),
};
/** Bucles continuos (sin costura). */
export const BUCLES: Record<string, () => Onda> = {
  viento: () => { const r = azar(301), x = filtrar(ruido(5, r), 'bp', (t) => 520 + 130 * Math.sin(t * 2.7) + 90 * Math.sin(t * 6.1), 0.55); sumar(x, filtrar(ruido(5, r), 'lp', 190), 0.9); return bucle(x, 0.16); },
  rodadura: () => { const r = azar(311), x = filtrar(ruido(3.4, r), 'bp', 210, 0.7); sumar(x, filtrar(ruido(3.4, r), 'bp', 850, 0.9), 0.35); return bucle(x, 0.17); },
  goma: () => bucle(goma(3.6, azar(321), 690), 0.17),
  raspado: () => bucle(raspado(2.8, azar(331)), 0.17),
  turbina: () => { const r = azar(341), x = tono(2.4, (t) => 2000 + 12 * Math.sin(t * 9)); sumar(x, filtrar(ruido(2.4, r), 'bp', 2000, 9), 1.4); sumar(x, tono(2.4, 3020), 0.25); return bucle(x, 0.12); },
};
function bucle(x: Onda, nivel: number) { filtrar(x, 'hp', 30); const y = cerrarBucle(x, 0.4); let m = 0; for (let i = 0; i < y.length; i++) m += y[i] * y[i]; return escalar(y, nivel / Math.sqrt(m / y.length)); }
