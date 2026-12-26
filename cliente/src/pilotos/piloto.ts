// Pilotos en 3D: cuerpo con buzo, cara, pelo, casco y copa, con fundido entre animaciones. Los datos los hornea herramientas/pilotos.mjs.
import * as THREE from 'three';
import { PELOS, type Aspecto } from './aspectos';
import { telaBuzo, telaOjos, telaPelo, telaPiel, precargarTexturas, type Medidas } from './telas';
import { crearCasco, crearCopa } from './utiles';

export type Gesto = 'quieto' | 'casco' | 'cruzado' | 'saludo' | 'festejo' | 'puno' | 'aplauso' | 'copa' | 'copa_baja' | 'baile' | 'derrota' | 'bronca' | 'volante' | 'camina';
type Rango = [number, number];
interface MallaJ { n: number; p: Rango; no: Rango; uv?: Rango; j?: Rango; w?: Rango; i: Rango }
interface ClipJ { n: number; seg: number; bucle: boolean; fijos: string; q: Rango; p: Rango }
interface CuerpoJ { huesos: { n: string; p: number; t: number[]; r: number[] }[]; inv: number[][]; animados: string[]; cara: MallaJ; buzo: MallaJ; ojos: MallaJ; cejas: MallaJ; pelos: Record<string, MallaJ>; clips: Record<Gesto, ClipJ>; medidas: Medidas }
interface Cuerpo { j: CuerpoJ; cara: THREE.BufferGeometry; buzo: THREE.BufferGeometry; ojos: THREE.BufferGeometry; cejas: THREE.BufferGeometry; pelos: Record<string, THREE.BufferGeometry>; clips: Record<string, THREE.AnimationClip>; inversas: THREE.Matrix4[]; esfera: THREE.Sphere }
let cuerpos: Record<'m' | 'f', Cuerpo> | null = null, cargando: Promise<void> | null = null;

function armar(j: CuerpoJ, bin: ArrayBuffer, escala: number): Cuerpo {
  const geo = (m: MallaJ, zona = false) => { const g = new THREE.BufferGeometry(), P = new Int16Array(bin, m.p[0], m.p[1]), N = new Int8Array(bin, m.no[0], m.no[1]), p = new Float32Array(m.n * 3), n = new Float32Array(m.n * 3), z = zona ? new Float32Array(m.n) : null; for (let i = 0; i < m.n; i++) { for (let k = 0; k < 3; k++) { p[i * 3 + k] = P[i * 4 + k] * escala; n[i * 3 + k] = N[i * 4 + k] / 127; } if (z) z[i] = P[i * 4 + 3]; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); if (z) g.setAttribute('zona', new THREE.BufferAttribute(z, 1)); if (m.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, m.uv[0], m.uv[1]), 2, true)); if (m.j && m.w) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bin, m.j[0], m.j[1]), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin, m.w[0], m.w[1]), 4, true)); } g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, m.i[0], m.i[1]), 1)); return g; };
  const clips: Record<string, THREE.AnimationClip> = {}; for (const [nombre, c] of Object.entries(j.clips)) { const q = new Int16Array(bin, c.q[0], c.q[1]), T = Float32Array.from({ length: c.n }, (_, i) => (i / (c.n - 1)) * c.seg), pistas: THREE.KeyframeTrack[] = []; let o = 0; j.animados.forEach((h, i) => { const k = c.fijos[i] === '1' ? 1 : c.n, v = new Float32Array(k * 4); for (let e = 0; e < v.length; e++) v[e] = q[o + e] / 32767; o += k * 4; pistas.push(new THREE.QuaternionKeyframeTrack(`${h}.quaternion`, k === 1 ? [0] : (T as unknown as number[]), v as unknown as number[])); }); pistas.push(new THREE.VectorKeyframeTrack('pelvis.position', T as unknown as number[], new Float32Array(bin, c.p[0], c.p[1]) as unknown as number[])); clips[nombre] = new THREE.AnimationClip(nombre, c.seg, pistas); }
  return { j, cara: geo(j.cara), buzo: geo(j.buzo, true), ojos: geo(j.ojos), cejas: geo(j.cejas), pelos: Object.fromEntries(Object.entries(j.pelos).map(([k, m]) => [k, geo(m)])), clips, inversas: j.inv.map((m) => new THREE.Matrix4().fromArray(m)), esfera: new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 1.6) };
}
/** baja los pilotos una sola vez (1 MB); se puede llamar por adelantado */
export function cargarPilotos(): Promise<void> {
  return (cargando ??= (async () => { const [j, b] = await Promise.all([fetch('/modelos/pilotos.json').then((r) => r.json()), fetch('/modelos/pilotos.bin').then((r) => r.arrayBuffer()), precargarTexturas()]); cuerpos = { m: armar(j.cuerpos.m, b, j.escala), f: armar(j.cuerpos.f, b, j.escala) }; })().catch((e) => { cargando = null; throw e; }));
}
export const pilotosListos = () => !!cuerpos;

export class PilotoVisual {
  readonly grupo = new THREE.Group(); readonly huesos: Record<string, THREE.Bone> = {}; aspecto: Aspecto;
  private c: Cuerpo; private mezcla: THREE.AnimationMixer; private accion: THREE.AnimationAction | null = null; private mios: { dispose(): void }[] = []; private casco: THREE.Group; private copa: THREE.Group | null = null; private pelo: THREE.Object3D[] = []; private puesto = false; private apoyada = true; gesto: Gesto = 'quieto'; private enMano = new THREE.Matrix4(); private v = new THREE.Vector3(); private v2 = new THREE.Vector3();
  constructor(a: Aspecto, op: { apodo?: string; numero?: number } = {}) {
    if (!cuerpos) throw new Error('faltó cargarPilotos()'); const c = (this.c = cuerpos[a.cuerpo]), j = c.j; this.aspecto = { ...a }; const huesos = j.huesos.map((h) => { const b = new THREE.Bone(); b.name = h.n; b.position.fromArray(h.t); b.quaternion.fromArray(h.r); this.huesos[h.n] = b; return b; }); j.huesos.forEach((h, i) => (h.p < 0 ? this.grupo : huesos[h.p]).add(huesos[i])); this.grupo.updateMatrixWorld(true);
    const esq = new THREE.Skeleton(huesos, c.inversas), piel = (g: THREE.BufferGeometry, m: THREE.Material) => { const s = new THREE.SkinnedMesh(g, m); s.bind(esq, new THREE.Matrix4()); s.castShadow = s.receiveShadow = true; s.boundingSphere = c.esfera; s.boundingBox = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2.4, 1)); this.grupo.add(s); this.mios.push(m); return s; }; this.mios.push(esq);
    const tp = telaPiel(a, j.medidas); piel(c.cara, tp); this.risa = tp.userData.u.uRisa; this.capucha = tp.userData.u.uCapucha; piel(c.buzo, telaBuzo(a, j.medidas, op.apodo ?? 'Rápido', op.numero ?? 7));
    const cab = new THREE.Group(), iH = j.huesos.findIndex((h) => h.n === 'Head'); c.inversas[iH].decompose(cab.position, cab.quaternion, cab.scale); this.huesos.Head.add(cab); const quieta = (g: THREE.BufferGeometry, m: THREE.Material, dy = 0, s = 1) => { const q = new THREE.Mesh(g, m); q.position.y = dy; if (s !== 1) { q.scale.setScalar(s); q.position.y = dy + (1 - s) * j.medidas.tope; } q.castShadow = true; q.receiveShadow = true; cab.add(q); this.mios.push(m); return q; };
    quieta(c.ojos, telaOjos(a.ojos)).castShadow = false; const mp = telaPelo(1, a.tinte), mp2 = telaPelo(2, a.tinte); quieta(c.cejas, mp).castShadow = false; this.mios.push(mp2);
    const id = PELOS[a.pelo].id, otro = cuerpos[a.cuerpo === 'm' ? 'f' : 'm'].j.medidas.tope, sex = id === 'SimpleParted' || id === 'Buzzed' ? 'm' : 'f', dy = sex === a.cuerpo ? 0 : j.medidas.tope - otro; if (id) this.pelo.push(quieta(c.pelos[id], id === 'Long' || id === 'Buns' ? mp2 : mp, dy, 1)); if (a.barba && a.cuerpo === 'm') quieta(c.pelos.Beard, mp);
    this.casco = crearCasco(a, op.numero ?? 7); this.casco.visible = false; this.grupo.add(this.casco); this.mios.push({ dispose: () => this.casco.userData.liberar() }); this.cab = cab;
    this.mezcla = new THREE.AnimationMixer(this.grupo);
    // el casco queda apoyado en la cadera: se guarda su lugar respecto de la mano que lo abraza
    this.poner('casco', 0); this.mezcla.update(0); this.grupo.updateMatrixWorld(true); const m = this.huesos.hand_l.matrixWorld, p = this.v.setFromMatrixPosition(m); this.enMano.compose(new THREE.Vector3(p.x - 0.13, p.y + 0.005, p.z + 0.035), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0.35, 0.1)), new THREE.Vector3(1, 1, 1)).premultiply(m.clone().invert()); this.poner('quieto', 0);
  }
  private cab: THREE.Group; private risa: { value: number }; private capucha: { value: number };
  /** cambia de animación con fundido; `ritmo` la acelera y `desde` (0..1) evita que dos pilotos se muevan a la par */
  poner(g: Gesto, fundido = 0.35, ritmo = 1, desde = 0) {
    if (this.accion && this.gesto === g && fundido) return; const a = this.mezcla.clipAction(this.c.clips[g]); a.reset(); a.time = desde * this.c.clips[g].duration; a.timeScale = ritmo; a.setEffectiveWeight(1); a.play(); if (this.accion && this.accion !== a) { if (fundido) a.crossFadeFrom(this.accion, fundido, false); else this.accion.stop(); } this.accion = a; this.gesto = g; this.casco.visible = this.puesto || g === 'casco';
    if (g === 'copa' || g === 'copa_baja') { if (!this.copa) { this.copa = crearCopa(); this.mios.push({ dispose: () => this.copa!.userData.liberar() }); this.grupo.add(this.copa); } this.apoyada = false; } else if (this.copa && !this.apoyada) { this.apoyada = true; this.copa.position.set(0.4, 0.235 * this.copa.children[0].scale.y, 0.28); this.copa.rotation.set(0, 0.4, 0); }
  }
  /** casco en la cabeza (el pelo se esconde para que no lo atraviese) */
  conCasco(b: boolean) { this.puesto = b; this.capucha.value = b ? 1 : 0; this.casco.visible = b || this.gesto === 'casco'; for (const p of this.pelo) p.visible = !b; }
  /** tamaño y color de la copa: 1 oro, 2 plata, 3 bronce */
  metal(n: 1 | 2 | 3) { this.copa?.userData.metal(n); }
  actualizar(dt: number) {
    this.mezcla.update(dt); const al = ALEGRE[this.gesto] ?? 0; this.risa.value += (al - this.risa.value) * Math.min(1, dt * 5); if (!this.casco.visible && !this.copa?.visible) return; this.grupo.updateWorldMatrix(true, false); for (const r of this.grupo.children) if ((r as THREE.Bone).isBone) r.updateMatrixWorld(true); const inv = MI.copy(this.grupo.matrixWorld).invert();
    if (this.casco.visible) { if (this.puesto) MA.multiplyMatrices(this.cab.matrixWorld, MB.makeTranslation(0, this.c.j.medidas.tope - 0.128, -0.006)); else MA.multiplyMatrices(this.huesos.hand_l.matrixWorld, this.enMano); MA.premultiply(inv).decompose(this.casco.position, this.casco.quaternion, this.casco.scale); }
    if (this.copa && !this.apoyada) { const a = this.v.setFromMatrixPosition(this.huesos.middle_01_l.matrixWorld).applyMatrix4(inv), b = this.v2.setFromMatrixPosition(this.huesos.middle_01_r.matrixWorld).applyMatrix4(inv); this.copa.position.copy(a).add(b).multiplyScalar(0.5); this.copa.position.y += this.gesto === 'copa' ? 0.05 : -0.012; this.copa.position.z += 0.02; this.copa.rotation.set(this.gesto === 'copa' ? -0.05 : 0.04, 0, Math.atan2(a.y - b.y, a.x - b.x)); }
  }
  liberar() { this.mezcla.stopAllAction(); this.mezcla.uncacheRoot(this.grupo); for (const m of this.mios) m.dispose(); this.mios.length = 0; this.grupo.removeFromParent(); }
}
/** cuánto sonríe en cada gesto (negativo: amargura) */
const ALEGRE: Partial<Record<Gesto, number>> = { saludo: 1, festejo: 1, copa: 1, copa_baja: 0.8, baile: 1, aplauso: 0.7, puno: 0.9, casco: 0.35, quieto: 0.25, derrota: -0.7, bronca: -1 };
const MI = new THREE.Matrix4(), MA = new THREE.Matrix4(), MB = new THREE.Matrix4();
