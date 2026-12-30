// Descarrilo de una formación, calculado una sola vez al armar la pista: cada coche son sus dos puntas unidas por un largo fijo, enganchadas con el de al lado.
// Hay peso, roce y un piso que se hunde; nadie vuela porque sí.
export interface Tren {
  /** punto de la vía a `s` metros y su dirección */ via: (s: number) => { x: number; z: number; tx: number; tz: number };
  /** altura del piso en (x, z) a los `t` segundos */ piso: (x: number, z: number, t: number) => number;
  /** altura de los rieles */ riel: number; coches: number; largo: number; /** punta del primer coche en t = 0 */ s0: number; /** m/s */ vel: number;
  /** segundo de la explosión que lo saca de la vía, y hasta qué metro de la vía queda sostenida */ t0: number; borde: number;
  /** empujón de la explosión en cada coche que se cae: [arriba, costado de la punta, costado de la cola] en m/s y cuánto termina volcado (radianes) */ golpe: [number, number, number, number][];
  /** desde este coche se corta el enganche y frenan arriba */ frenan: number; dura: number;
}
export interface Marcha { /** x, y, z, rumbo, cabeceo, vuelco */ en: (coche: number, t: number, sale: number[]) => number[]; /** primer golpe contra el piso de cada coche que se cae */ toca: { t: number; x: number; z: number }[]; /** velocidad más alta hacia arriba y altura máxima sobre los rieles: para las pruebas */ sube: number; techo: number }

const G = 9.8, H = 1 / 120, ANCHO = 3.3;
export function descarrilar(T: Tren): Marcha {
  const n = T.coches, N = n * 2, paso = T.largo + 0.6, X = new Float64Array(N * 3), V = new Float64Array(N * 3), A = new Float64Array(N * 3), S = new Float64Array(N), suelto = new Uint8Array(N), vu = new Float64Array(n), toca: Marcha['toca'] = [], cuadros = Math.ceil(T.dura * 60) + 1, D = new Float32Array(cuadros * n * 6); let sube = 0, techo = 0;
  for (let i = 0; i < N; i++) { S[i] = T.s0 - (i >> 1) * paso - (i % 2) * T.largo; const p = T.via(S[i]); X.set([p.x, T.riel, p.z], i * 3); V.set([p.tx * T.vel, 0, p.tz * T.vel], i * 3); }
  let golpeado = false, vAtras = T.vel;
  const largo = (a: number, b: number, l: number, soloEmpuja = false) => { const dx = X[b * 3] - X[a * 3], dy = X[b * 3 + 1] - X[a * 3 + 1], dz = X[b * 3 + 2] - X[a * 3 + 2], d = Math.hypot(dx, dy, dz) || 1e-6; if (soloEmpuja && d >= l) return; const k = ((d - l) / d) * 0.5; for (const [i, s] of [[a, k], [b, -k]]) { X[i * 3] += dx * s; X[i * 3 + 1] += dy * s; X[i * 3 + 2] += dz * s; } };
  for (let q = 0; q < cuadros * 2; q++) {
    const t = q * H;
    if (!golpeado && t >= T.t0) { golpeado = true; for (let c = 0; c < Math.min(n, T.frenan); c++) { const [up, f, r] = T.golpe[c] ?? [0, 0, 0]; for (const [i, l] of [[c * 2, f], [c * 2 + 1, r]]) { const p = T.via(S[i]); if (S[i] < T.borde) continue; V[i * 3] += -p.tz * l; V[i * 3 + 1] += up; V[i * 3 + 2] += p.tx * l; suelto[i] = 1; } } }
    A.set(X);
    // los de atrás frenan arriba, sobre la vía
    if (t >= T.t0) vAtras = Math.max(0, vAtras - 9 * H);
    for (let i = 0; i < N; i++) { const c = i >> 1, k = i * 3; if (c >= T.frenan) { S[i] += vAtras * H; const p = T.via(S[i]); X.set([p.x, T.riel, p.z], k); continue; }
      if (!suelto[i]) { S[i] += Math.hypot(V[k], V[k + 2]) * H; if (S[i] >= T.borde && t >= T.t0) { suelto[i] = 1; const g = T.golpe[c], p = T.via(S[i]), l = (g?.[1 + (i % 2)] ?? 0) * 0.7; V[k] += -p.tz * l; V[k + 2] += p.tx * l; } }
      if (suelto[i]) V[k + 1] -= G * H; X[k] += V[k] * H; X[k + 1] += V[k + 1] * H; X[k + 2] += V[k + 2] * H; }
    for (let it = 0; it < 8; it++) {
      for (let c = 0; c < T.frenan; c++) { largo(c * 2, c * 2 + 1, T.largo); if (c + 1 < T.frenan) largo(c * 2 + 1, c * 2 + 2, 0.6, t > T.t0 + 0.9); }
      // dos coches no ocupan el mismo lugar
      if (t > T.t0) for (let a = 0; a < T.frenan; a++) for (let b = a + 1; b < T.frenan; b++) for (let u = 0; u <= 4; u++) for (let w = 0; w <= 4; w++) { if (b === a + 1 && u >= 3 && w <= 1) continue; const fu = u / 4, fw = w / 4, at = (i: number, f: number, e: number) => X[i * 6 + e] + (X[i * 6 + 3 + e] - X[i * 6 + e]) * f, dy = at(b, fw, 1) - at(a, fu, 1); if (Math.abs(dy) > 3) continue; const dx = at(b, fw, 0) - at(a, fu, 0), dz = at(b, fw, 2) - at(a, fu, 2), d = Math.hypot(dx, dz) || 1e-6; if (d >= ANCHO) continue; const m = Math.min(0.02, ((ANCHO - d) / d) * 0.15); for (const [i, f, s] of [[a, fu, -m], [b, fw, m]]) { X[i * 6] += dx * s * (1 - f); X[i * 6 + 2] += dz * s * (1 - f); X[i * 6 + 3] += dx * s * f; X[i * 6 + 5] += dz * s * f; } }
      for (let i = 0; i < T.frenan * 2; i++) { const k = i * 3; if (!suelto[i]) { const p = T.via(S[i]), av = (X[k] - p.x) * p.tx + (X[k + 2] - p.z) * p.tz; S[i] += av; const r = T.via(S[i]); X[k] = r.x; X[k + 1] = T.riel; X[k + 2] = r.z; } else { const y = T.piso(X[k], X[k + 2], t); if (X[k + 1] < y) X[k + 1] = y; } }
    }
    for (let i = 0; i < T.frenan * 2; i++) { const k = i * 3, c = i >> 1; for (let e = 0; e < 3; e++) V[k + e] = (X[k + e] - A[k + e]) / H; if (!suelto[i]) { if (t >= T.t0) { const f = Math.max(0, 1 - (3 * H) / (Math.hypot(V[k], V[k + 2]) || 1)); V[k] *= f; V[k + 2] *= f; } continue; }
      V[k + 1] = Math.min(V[k + 1], 5); // un golpe lo acomoda, no lo dispara
      if (X[k + 1] <= T.piso(X[k], X[k + 2], t) + 0.02) { const v = Math.hypot(V[k], V[k + 2]), f = v > 0 ? Math.max(0, 1 - (8.5 * H) / v) : 0; V[k] *= f; V[k + 2] *= f; if (V[k + 1] > 0) V[k + 1] *= 0.3; if (!toca[c] && T.piso(X[k], X[k + 2], t) < T.riel - 3) toca[c] = { t, x: X[k], z: X[k + 2] }; }
      if (t > T.t0) { sube = Math.max(sube, V[k + 1]); techo = Math.max(techo, X[k + 1] - T.riel); } }
    for (let c = 0; c < T.frenan; c++) if (suelto[c * 2] || suelto[c * 2 + 1]) { const y = (X[c * 6 + 1] + X[c * 6 + 4]) / 2, fin = T.golpe[c]?.[3] ?? 0, k = Math.min(1, Math.max(0, (T.riel - y) / (T.riel - 1.5))), falta = fin * k - vu[c]; vu[c] += Math.max(-2.4 * H, Math.min(2.4 * H, falta)); }
    if (q % 2 === 0) for (let c = 0; c < n; c++) { const a = c * 6, dx = X[a] - X[a + 3], dy = X[a + 1] - X[a + 4], dz = X[a + 2] - X[a + 5]; D.set([(X[a] + X[a + 3]) / 2, (X[a + 1] + X[a + 4]) / 2, (X[a + 2] + X[a + 5]) / 2, Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)), vu[c]], ((q / 2) * n + c) * 6); }
  }
  return { toca, sube, techo, en(c, t, sale) { const f = Math.max(0, Math.min(cuadros - 1.001, t * 60)), i = Math.floor(f), k = f - i, a = (i * n + c) * 6, b = a + n * 6; for (let e = 0; e < 6; e++) { let d = D[b + e] - D[a + e]; if (e === 3) d = Math.atan2(Math.sin(d), Math.cos(d)); sale[e] = D[a + e] + d * k; } return sale; } };
}
