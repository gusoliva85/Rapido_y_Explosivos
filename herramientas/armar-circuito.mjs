// Pasa un recorrido de datos/pistas/<id>.mjs al juego: calcula dónde va cada trampa y escribe cliente/src/datos/<id>.ts. Uso: node herramientas/armar-circuito.mjs costanera
import F from 'node:fs'; import { Pista } from '../cliente/src/nucleo/pista.ts';
const id = process.argv[2] ?? 'costanera', M = await import(`../datos/pistas/${id}.mjs`), def = M.default, listas = M.LISTAS ?? def.alternas.map((a) => a.id), alternas = def.alternas.filter((a) => listas.includes(a.id)), p = new Pista({ ...def, alternas }), r = (v) => Math.round(v * 10) / 10, det = [], libre = [];
for (const [s, tipo0, k, nombre, lado, ruta] of M.TRAMPAS) {
  if (ruta && !listas.includes(ruta)) continue; const tipo = tipo0 === 'cisterna' ? 'camion_cisterna' : tipo0, R = p.ruta(ruta ?? 'principal') ?? p.principal, m = p.muestra(s, R), [mas, mira] = M.PUESTO[tipo0], o = (m.ancho / 2 + mas) * lado, x = m.x - m.tz * o, z = m.z + m.tx * o;
  det.push({ id: k, tipo, nivel: 1, nombre, x: r(x), z: r(z), rumbo: +(mira ? Math.atan2(m.x - x, m.z - z) : Math.atan2(m.tx, m.tz)).toFixed(3), objetivo: [r(m.x), r(m.z)], ...(ruta ? { ruta } : {}) }); if (!/colectivo_cruza|helicoptero/.test(tipo)) libre.push([r(x), r(z), { grua_carga: 14, fachada: 13, camion_cisterna: 9, contenedores: 9, arbol: 7, pantalla: 5, camion_troncos: 9, silo: 8 }[tipo] ?? 5]);
}
const sup = (M.SUPERES ?? []).filter((q) => listas.includes(q.abreRuta)), t = (v) => JSON.stringify(v);
F.writeFileSync(new URL(`../cliente/src/datos/${id}.ts`, import.meta.url), `// Generado por herramientas/armar-circuito.mjs desde datos/pistas/${id}.mjs: no se edita a mano.
import type { DefCircuito } from '../nucleo/tipos';
export const ${id.toUpperCase()}: DefCircuito = {
  id: ${t(M.ID)}, zona: ${t(def.zona)}, nombre: ${t(def.nombre)}, cerrado: ${def.cerrado}, ${def.holgura ? `holgura: ${def.holgura}, ` : ''}${def.apuro ? `apuro: ${def.apuro}, ` : ''}${def.bravura !== undefined ? `bravura: ${def.bravura}, ` : ''}${def.sinMeta ? `sinMeta: ${JSON.stringify(def.sinMeta)}, ` : ''} largada: ${t(def.largada)},
  principal: ${t(def.principal)},
  alternas: [
${alternas.map((a) => '    ' + t(a)).join(',\n')},
  ],
  detonadores: [
${[...det, ...sup].map((a) => '    ' + t(a)).join(',\n')},
  ],
  despejar: ${t(libre)},
};
`); console.log(def.nombre, r(p.largo), 'm ·', det.length, 'trampas ·', sup.length, 'súper ·', alternas.map((a) => a.id).join(' '));
