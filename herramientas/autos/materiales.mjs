// Materiales por vértice. k: clase (0 fijo, 1 pintura, 2 pintura 2, 3 malla, 4 plástico graneado, 5 carbono, 6 patente, 7 goma, 8 junta de chapa, 9 línea fina: 8 y 9 nunca bajan de un píxel) · r rugosidad · t metal
// e: canal de luz (0 nada, 1 faro, 2 posición+freno, 3 baliza azul, 4 baliza roja, 5 cartel, 6 diurna, 7 sólo freno, 8 neón) · a: opacidad (vidrios)
const lin = (h) => [16, 8, 0].map((s) => { const c = ((h >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
let n = 0; const m = (hex, r, t = 0, o = {}) => ({ id: ++n, c: lin(hex), r, t, k: 0, e: 0, ...o });
export const color = (hex, r = 0.4, t = 0, o) => m(hex, r, t, o);
export const MT = {
  pintura: m(0xffffff, 0.3, 0.4, { k: 1 }), pintura2: m(0xffffff, 0.3, 0.3, { k: 2 }), plastico: m(0x17181a, 0.62, 0, { k: 4 }), negroBrillo: m(0x08090a, 0.16), negro: m(0x060606, 0.95), pasarueda: m(0x070708, 0.95), bajo: m(0x0a0a0b, 0.92),
  goma: m(0x0c0c0d, 0.86, 0, { k: 7 }), burlete: m(0x050505, 0.5, 0, { k: 9 }), fino: m(0x08090a, 0.25, 0, { k: 9 }), junta: m(0x020202, 0.5, 0, { k: 8 }), malla: m(0x0b0c0d, 0.45, 0.3, { k: 3 }), carbono: m(0x1b1d20, 0.3, 0.1, { k: 5 }), cromo: m(0xd8dce0, 0.1, 1), cromoOscuro: m(0x50555c, 0.22, 1), acero: m(0x8d9297, 0.38, 1), escape: m(0x9a9da3, 0.24, 1), tubo: m(0x020202, 1), titanio: m(0x5d6fa0, 0.25, 1), aluminio: m(0xb9bec4, 0.28, 1), grafito: m(0x2a2d31, 0.32, 0.9), dorado: m(0xb98a3c, 0.26, 1), blanco: m(0xe9e9e6, 0.35), disco: m(0x7c8186, 0.35, 1), caliper: m(0xb0141a, 0.35), caliperAmarillo: m(0xe2a50c, 0.35), caliperNegro: m(0x222326, 0.5),
  interior: m(0x24262a, 0.8), casco: m(0xb9bcc0, 0.25), visor: m(0x0a0c12, 0.08, 0.4), buzo: m(0x2a2f3a, 0.8), amarillo: m(0xf5b800, 0.3), rojo: m(0xb5141a, 0.35), azul: m(0x12408f, 0.3), madera: m(0x7a5534, 0.8), soga: m(0x3f66a8, 0.9),
  led: m(0xf4f8ff, 0.1, 0, { e: 1 }), diurna: m(0xeaf4ff, 0.2, 0, { e: 6 }), ledRojo: m(0xff1a10, 0.3, 0, { e: 2 }), freno: m(0xff140c, 0.3, 0, { e: 7 }), fondoOptica: m(0x5a0c0c, 0.3, 0.6, { e: 7 }), balizaAzul: m(0x1a4dff, 0.2, 0, { e: 3 }), balizaRoja: m(0xff1a14, 0.2, 0, { e: 4 }), cartel: m(0xfff1cf, 0.4, 0, { e: 5 }), cartelRojo: m(0xff2a12, 0.4, 0, { e: 5 }), neon: m(0x35e0ff, 0.3, 0, { e: 8 }),
  lenteAtras: m(0x7a0a0a, 0.15, 0, { e: 2 }),
  patente: m(0xffffff, 0.35, 0, { k: 6 }), cristal: m(0x0a0e12, 0.04, 0, { a: 0.6 }), cristalOscuro: m(0x050608, 0.04, 0, { a: 0.86 }), cristalAzul: m(0x0a1a2c, 0.04, 0, { a: 0.62 }), lenteClara: m(0xcfd8e0, 0.03, 0, { a: 0.1 }), lenteRoja: m(0x9c0a0a, 0.06, 0, { a: 0.5, e: 2 }),
};
for (const [k, x] of Object.entries(MT)) x.nombre = k;
