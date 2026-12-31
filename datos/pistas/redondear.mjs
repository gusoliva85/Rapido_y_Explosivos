// Pasa un trazo por esquinas a puntos de recorrido: las rectas quedan rectas y cada esquina se dobla con su radio.
// Cada esquina es [x, z, ancho, radio, altura]. Sin radio, el punto queda donde está. En `cerrado`, la última se une con la primera.
export function redondear(E, cerrado = false) {
  const n = E.length, S = [], q = (i) => E[(i + n) % n], d = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), r1 = (v) => Math.round(v * 10) / 10;
  const media = (i) => { if (!cerrado && (i <= 0 || i >= n - 1)) return 0; const a = q(i - 1), b = q(i), c = q(i + 1), l1 = d(a, b), l2 = d(b, c), co = Math.max(-1, Math.min(1, ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (l1 * l2))), g = Math.acos(co); return { g, t: (b[3] || 0) * Math.tan(g / 2), l1, l2 }; };
  const M = E.map((_, i) => media(i)); const pon = (x, z, w, h) => { const u = S.at(-1); if (u && Math.hypot(u[0] - x, u[1] - z) < 8) return; S.push([r1(x), r1(z), w, ...(h ? [h] : [])]); };
  for (let i = 0; i < n; i++) {
    const b = E[i], m = M[i], w = b[2], h = b[4] || 0; if (!m || !b[3] || m.g < 0.04) { pon(b[0], b[1], w, h); continue; }
    const a = q(i - 1), c = q(i + 1), ma = M[(i - 1 + n) % n], mc = M[(i + 1) % n], cabe = (l, o) => Math.max(l / 2, l - (o ? o.t : 0)) - 1, t = Math.min(m.t, cabe(m.l1, ma), cabe(m.l2, mc)), R = t / Math.tan(m.g / 2);
    const u = [(b[0] - a[0]) / m.l1, (b[1] - a[1]) / m.l1], v = [(c[0] - b[0]) / m.l2, (c[1] - b[1]) / m.l2], lado = Math.sign(u[0] * v[1] - u[1] * v[0]), P0 = [b[0] - u[0] * t, b[1] - u[1] * t], C = [P0[0] - u[1] * lado * R, P0[1] + u[0] * lado * R], k = Math.max(2, Math.round((m.g * R) / 14));
    if (R < 22) console.log('curva cerrada', b[0], b[1], 'radio', R.toFixed(0));
    if (m.l1 - t - (ma ? ma.t : 0) > 40) pon(P0[0] - u[0] * 14, P0[1] - u[1] * 14, w, h); // la recta entra derecha a la curva
    for (let j = 0; j <= k; j++) { const g = (j / k) * m.g * lado, x = P0[0] - C[0], z = P0[1] - C[1]; pon(C[0] + x * Math.cos(g) - z * Math.sin(g), C[1] + x * Math.sin(g) + z * Math.cos(g), w, h); }
    if (m.l2 - t - (mc ? mc.t : 0) > 40) pon(b[0] + v[0] * (t + 14), b[1] + v[1] * (t + 14), w, h);
  }
  return S;
}
