// Señal de aviso de las trampas comunes: franja rayada sobre la parte de la calzada que va a volar, balizas en su borde
// y tableros con flechas que empujan hacia el carril libre. Una sola malla y un solo programa para todas.
import * as THREE from 'three';
import type { Pista } from '../../nucleo/pista';

export interface Zona { s: number; s0: number; s1: number; lado: number; cubre: number; desde: number; hasta: number; /** franja que cruza la calzada: desvío lateral al entrar y al salir */ cruza?: [number, number]; /** cruza la calle entera: sin tableros, no hay carril para señalar */ barre?: boolean }
const VERT = /* glsl */ `
attribute vec4 a; varying vec4 vA; varying vec2 vU; uniform float uK; // a: tipo, u, v, fase
void main(){ vA = a; vU = uv; vec3 p = position; vec4 mv = modelViewMatrix * vec4(p, 1.0);
  if (a.x > 0.5 && a.x < 1.5) { float t = max(1.25, -mv.z * 0.012); mv.xy += (uv - 0.5) * 2.0 * t; }
  gl_Position = projectionMatrix * mv; }`;
const FRAG = /* glsl */ `
varying vec4 vA; varying vec2 vU; uniform float uT, uK, uDir, uP;
void main(){
  vec3 rojo = vec3(1.0, 0.13, 0.03), ambar = vec3(1.0, 0.50, 0.05); float pulso = 0.62 + 0.38 * sin(uT * 16.0); vec3 c; float b;
  if (vA.x < 0.5) { // piso: rayas que corren hacia el carril libre, borde encendido
    float r = smoothstep(0.42, 0.5, abs(fract((vA.y + vA.z * 0.7) * 0.20 - uT * 1.6) - 0.5) * 2.0 - 0.02); float borde = smoothstep(0.7, 0.35, vA.y) + smoothstep(0.75, 0.3, vA.w);
    float entra = smoothstep(0.0, 1.0, uK * 1.4 - vA.w * 0.0); b = (r * 0.34 + 0.07 + min(borde, 1.0) * 1.1) * pulso * entra; c = mix(rojo, ambar, r * 0.35); }
  else if (vA.x < 1.5) { float r = length(vU - 0.5) * 2.0; float on = step(0.5, fract(uT * 3.2 + vA.w)); b = (pow(max(0.0, 1.0 - r), 3.0) * 2.4 + smoothstep(0.24, 0.12, r) * 3.0) * (0.25 + on); c = mix(ambar, rojo, step(0.5, fract(vA.w * 2.0 + 0.01))); }
  else if (vA.x > 2.5) { // cortina de luz: marca de lejos hasta dónde llega
    float v = 1.0 - vU.y; b = v * v * (0.30 + 0.55 * smoothstep(0.35, 0.5, abs(fract(vU.x * 0.25 - uT * 1.3) - 0.5))) * pulso + smoothstep(0.05, 0.0, vU.y) * 1.2; c = rojo; }
  else { // tablero de flechas
    vec2 q = vec2(uDir > 0.0 ? vU.x : 1.0 - vU.x, vU.y); float x = q.x * 3.0, k = floor(x), f = fract(x) - 0.25 - 0.45 * (1.0 - abs(q.y - 0.5) * 2.0); float g = smoothstep(0.17, 0.10, abs(f)) * step(0.1, q.y) * step(q.y, 0.9); vec2 m = min(q, 1.0 - q) * vec2(5.2, 2.2); float marco = smoothstep(0.16, 0.10, min(m.x, m.y));
    b = g * (0.35 + 2.6 * step(0.5, fract(uT * 2.6 - k / 3.0 + 0.3))) + marco * 0.8; c = ambar; float kp = uK * uP; gl_FragColor = vec4(c * b * kp * 1.7, kp * 0.82); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
    return; }
  gl_FragColor = vec4(c * b * uK * 1.7, vA.x < 0.5 ? uK * 0.12 : 0.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export class Aviso {
  malla: THREE.Mesh; private m: THREE.ShaderMaterial;
  constructor(pista: Pista, zonas: Zona[]) {
    const P: number[] = [], U: number[] = [], A: number[] = [], ix: number[] = []; const v = (p: { x: number; y: number; z: number }, dy: number, u: number, w: number, a: [number, number, number, number]) => { P.push(p.x, p.y + dy, p.z); U.push(u, w); A.push(...a); return P.length / 3 - 1; }, q = (a: number, b: number, c: number, d: number) => ix.push(a, b, c, a, c, d);
    for (const z of zonas) {
      if (z.cruza) { const [l0, l1] = z.cruza, L = z.s1 - z.s0, n = Math.round(L / 2), an = z.cubre, pt = (f: number, d: number) => pista.punto(pista.envolver(z.s0 + L * f), l0 + (l1 - l0) * f + d); let A0 = -1, B0 = -1; for (let i = 0; i <= n; i++) { const w = (i / n) * L, f = Math.min(w, L - w), a = v(pt(i / n, -an / 2), 0.06, 0, 0, [0, 0, w, f]), b = v(pt(i / n, an / 2), 0.06, 1, 0, [0, an, w, f]); if (i) q(A0, B0, b, a); A0 = a; B0 = b; } for (let i = 0; i < 10; i++) { const p = pt((i >> 1) / 4, (i % 2 ? 1 : -1) * an / 2), a: [number, number, number, number] = [1, 0, 0, (i % 2) * 0.5]; q(v(p, 0.9, 0, 0, a), v(p, 0.9, 1, 0, a), v(p, 0.9, 1, 1, a), v(p, 0.9, 0, 1, a)); } continue; }
      const largo = z.s1 - z.s0, n = Math.max(2, Math.round(largo / 2)), lat = (s: number, d: number) => z.lado * (pista.muestra(pista.envolver(s)).ancho / 2 - z.cubre + d), pt = (s: number, d: number) => pista.punto(pista.envolver(s), lat(s, d)); let A0 = -1, B0 = -1;
      for (let i = 0; i <= n; i++) { const w = (i / n) * largo, s = z.s0 + w, f = Math.min(w, largo - w), a = v(pt(s, 0), 0.06, 0, 0, [0, 0, w, f]), b = v(pt(s, z.cubre - 0.3), 0.06, 1, 0, [0, z.cubre, w, f]); if (i) q(A0, B0, b, a); A0 = a; B0 = b; }
      for (let i = 0; i < 6; i++) { const p = pt(z.s0 + (largo * i) / 5, 0.1), a: [number, number, number, number] = [1, 0, 0, (i % 2) * 0.5]; q(v(p, 0.9, 0, 0, a), v(p, 0.9, 1, 0, a), v(p, 0.9, 1, 1, a), v(p, 0.9, 0, 1, a)); }
      { const cor = (pts: { x: number; y: number; z: number }[]) => { let u = 0; for (let i = 0; i + 1 < pts.length; i++) { const p = pts[i], q2 = pts[i + 1], l = Math.hypot(q2.x - p.x, q2.z - p.z), a: [number, number, number, number] = [3, 0, 0, 0]; q(v(p, 0.05, u, 0, a), v(q2, 0.05, u + l, 0, a), v(q2, 5, u + l, 1, a), v(p, 5, u, 1, a)); u += l; } }; const bor = []; for (let i = 0; i <= 8; i++) bor.push(pt(z.s0 + (largo * i) / 8, 0)); cor([pt(z.s0, z.cubre - 0.3), pt(z.s0, 0)]); cor(bor); }
      const nt = z.barre ? 0 : z.cubre > 11 ? 2 : 1; for (let k = 0; k < nt; k++) { const c = 3.4 + k * 6, s = z.s0 - 1, i = pt(s, c - 2.6), e = pt(s, c + 2.6), a: [number, number, number, number] = [2, 0, 0, 0]; q(v(i, 0.75, 0, 0, a), v(e, 0.75, 1, 0, a), v(e, 2.95, 1, 1, a), v(i, 2.95, 0, 1, a)); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(ix); g.computeBoundingSphere();
    this.m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uT: { value: 0 }, uK: { value: 0 }, uDir: { value: -1 }, uP: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
    this.malla = new THREE.Mesh(g, this.m); this.malla.name = 'fx_aviso'; this.malla.renderOrder = 6; this.malla.visible = false;
  }
  /** t = segundos desde el disparo; fin = cuándo termina la zona letal */
  poner(t: number, fin: number, golpe = Infinity) { this.m.uniforms.uP.value = Math.min(1, Math.max(0, 1 - (t - golpe) / 0.18)); /* cuando cae el objeto, los tableros se apagan y dejan ver */ const k = t < 0 ? 0 : Math.min(1, t / 0.12) * Math.min(1, Math.max(0, (fin - t) / 0.25)); this.malla.visible = k > 0; this.m.uniforms.uK.value = k; this.m.uniforms.uT.value = t; }
  liberar() { this.malla.geometry.dispose(); this.m.dispose(); this.malla.removeFromParent(); }
}
