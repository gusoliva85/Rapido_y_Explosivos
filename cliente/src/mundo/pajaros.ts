// Pájaros de la Reserva: garzas blancas planeando sobre la laguna, biguás en fila y bandadas de cotorras que salen volando cuando pasa un auto.
// Un solo dibujo para todos: la aleteada la hace la placa de video.
import * as THREE from 'three';
import type { Pista } from '../nucleo/pista';
import { az } from './geo';

type Clase = 'garza' | 'bigua' | 'cotorra';
interface Ave { clase: Clase; /** centro y radio de la vuelta, o lugar donde está posada */ x: number; y: number; z: number; r: number; fase: number; vel: number; bandada: number }
const COL: Record<Clase, [number, number, number]> = { garza: [0.9, 0.9, 0.86], bigua: [0.035, 0.035, 0.04], cotorra: [0.22, 0.62, 0.07] }, TAM: Record<Clase, number> = { garza: 1.15, bigua: 1.15, cotorra: 0.85 };

/** cuerpo, cuello y dos alas quebradas. `aAla` dice cuánto se mueve cada punta */
function geometria() {
  const p: number[] = [], a: number[] = [], t = (v: number[][]) => { for (const [x, y, z, w] of v) { p.push(x, y, z); a.push(w); } };
  for (const s of [-1, 1]) { t([[0, 0.02, 0.22, 0], [s * 0.62, 0.06, 0.16, 0.45], [0, 0.02, -0.16, 0]]); t([[s * 0.62, 0.06, 0.16, 0.45], [s * 0.55, 0.04, -0.16, 0.4], [0, 0.02, -0.16, 0]]); t([[s * 0.62, 0.06, 0.16, 0.45], [s * 1.25, 0.02, -0.12, 1], [s * 0.55, 0.04, -0.16, 0.4]]); t([[0, 0.1, 0.1, 0], [s * 0.1, 0, 0, 0], [0, 0.03, 0.75, 0]]); t([[0, 0.1, 0.1, 0], [0, 0, -0.65, 0], [s * 0.1, 0, 0, 0]]); t([[0, -0.09, 0.05, 0], [0, 0.03, 0.75, 0], [s * 0.1, 0, 0, 0]]); t([[0, -0.09, 0.05, 0], [s * 0.1, 0, 0, 0], [0, 0, -0.65, 0]]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aAla', new THREE.Float32BufferAttribute(a, 1)); g.computeVertexNormals(); return g;
}

export class Pajaros {
  malla: THREE.InstancedMesh; private aves: Ave[] = []; private vuelo: THREE.InstancedBufferAttribute; private reloj = { value: 0 }; private o = new THREE.Object3D(); private bandadas: { x: number; z: number; tx: number; tz: number; t: number }[] = [];
  constructor(grupo: THREE.Object3D, pista: Pista, alto: (x: number, z: number) => number, desde: number, hasta: number, bajo: boolean) {
    const A = this.aves, poner = (clase: Clase, x: number, y: number, z: number, r: number, vel: number, k: number, bandada = -1) => A.push({ clase, x, y, z, r, vel, fase: az(k, 81) * 6.28, bandada });
    // garzas y biguás dando vueltas sobre el agua
    for (let k = 0; k < (bajo ? 7 : 14); k++) { const s = desde + ((hasta - desde) * (k + az(k, 80))) / (bajo ? 7 : 14), q = pista.punto(s, pista.muestra(s).ancho / 2 + 12 + az(k, 82) * 26); poner(k % 3 === 2 ? 'bigua' : 'garza', q.x, 5 + az(k, 83) * 9, q.z, 11 + az(k, 84) * 17, (az(k, 85) < 0.5 ? -1 : 1) * (7 + az(k, 86) * 3), k); }
    // bandadas posadas al costado: se levantan con el ruido
    for (const [n, f] of [0.1, 0.3, 0.5, 0.7, 0.88].entries()) { const s = desde + (hasta - desde) * f, l = n % 2 ? 1 : -1, m = pista.muestra(s), c = pista.punto(s, l * (m.ancho / 2 + 2)); this.bandadas.push({ x: c.x, z: c.z, tx: m.tx - m.tz * l * -0.5, tz: m.tz + m.tx * l * -0.5, t: -1 }); for (let k = 0; k < (bajo ? 6 : 12); k++) { const q = pista.punto(s + (az(k, n + 90) - 0.5) * 9, l * (m.ancho / 2 + 1.8 + az(k, n + 95) * 3)); poner(n % 2 || n === 2 ? 'garza' : 'cotorra' /* las verdes se pierden contra los árboles: la mayoría, blancas */, q.x, Math.max(0, alto(q.x, q.z)) + 1 + az(k, n + 99) * 0.7, q.z, 0, 1, k + n * 20, n); } }
    const g = geometria(), n = A.length; this.vuelo = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aVuelo', this.vuelo); const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), rel = this.reloj;
    m.onBeforeCompile = (s) => { s.uniforms.uT = rel; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAla; attribute vec2 aVuelo; uniform float uT;').replace('#include <begin_vertex>', 'vec3 transformed=position; { float f=sin(uT*aVuelo.y+float(gl_InstanceID)*1.7); transformed.y+=aAla*f*.62*aVuelo.x; transformed.x*=mix(.3,1.-.18*aAla*abs(f),step(.01,aVuelo.x)); }'); };
    this.malla = new THREE.InstancedMesh(g, m, n); this.malla.name = 'pajaros'; this.malla.frustumCulled = false; A.forEach((a, i) => this.malla.setColorAt(i, new THREE.Color(...COL[a.clase]))); grupo.add(this.malla); this.centro = pista.punto((desde + hasta) / 2, 0); this.actualizar(0, 1e6, 1e6);
  }
  private centro: { x: number; z: number };
  /** x,z = la cámara, que va pegada al auto */
  actualizar(dt: number, x: number, z: number) {
    const cerca = Math.hypot(this.centro.x - x, this.centro.z - z) < 560; this.malla.visible = cerca; if (!cerca && dt) { for (const b of this.bandadas) b.t = -1; return; } this.reloj.value += dt; const T = this.reloj.value, O = this.o, V = this.vuelo.array as Float32Array;
    for (const b of this.bandadas) { if (b.t < 0 && Math.hypot(b.x - x, b.z - z) < 88) b.t = 0; else if (b.t >= 0) b.t += dt; }
    this.aves.forEach((a, i) => {
      if (a.bandada < 0) { const w = a.vel / a.r, t = a.fase + T * w; O.position.set(a.x + Math.cos(t) * a.r, a.y + Math.sin(T * 0.4 + a.fase) * 1.4, a.z + Math.sin(t) * a.r); O.rotation.set(0, Math.atan2(-Math.sin(t) * w, Math.cos(t) * w), Math.sign(w) * 0.28, 'YXZ'); const plan = Math.sin(T * 0.55 + a.fase * 3) > 0.1; V[i * 2] = plan ? 0.12 : 1; V[i * 2 + 1] = a.clase === 'garza' ? 9 : 15; O.scale.setScalar(TAM[a.clase]); }
      else { const b = this.bandadas[a.bandada], t = Math.max(0, b.t - az(i, 71) * 0.55); if (t <= 0) { O.position.set(a.x, a.y, a.z); O.rotation.set(-0.35, a.fase, 0); V[i * 2] = 0; O.scale.setScalar(TAM[a.clase]); } else { const v = a.clase === 'garza' ? 14 : 22, d = (v * t * t) / (t + 0.8), e = (az(i, 72) - 0.5) * 1.1, dx = b.tx + b.tz * e, dz = b.tz - b.tx * e, l = Math.hypot(dx, dz); O.position.set(a.x + (dx / l) * d, a.y + 7 * (1 - Math.exp(-t * 1.5)) + az(i, 73) * t * 0.9 + Math.sin(T * 3 + i) * 0.25, a.z + (dz / l) * d); O.rotation.set(-0.3 * Math.exp(-t), Math.atan2(dx, dz), Math.sin(T * 2 + i) * 0.15, 'YXZ'); V[i * 2] = 1; V[i * 2 + 1] = a.clase === 'garza' ? 13 : 24; O.scale.setScalar(t > 9 ? 0 : TAM[a.clase]); } }
      O.updateMatrix(); this.malla.setMatrixAt(i, O.matrix); });
    this.malla.instanceMatrix.needsUpdate = true; this.vuelo.needsUpdate = true;
  }
  liberar() { this.malla.geometry.dispose(); (this.malla.material as THREE.Material).dispose(); }
}
