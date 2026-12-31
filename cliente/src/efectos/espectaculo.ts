// Punto de entrada del módulo de efectos: arma los detonables del circuito y expone los efectos sueltos.
import * as THREE from 'three';
import type { Contexto, DefCircuito, Detonable, Sacudida } from '../nucleo/tipos';
import type { Pista } from '../nucleo/pista';
import { Fx } from './fx';
import { crearMateriales, vestirArboles } from './modelado';
import { POLVO } from './particulas';
import type { Taller } from './detonadores/base';
import { armar } from './detonadores/armar';
import { Corredor } from './corredor';

export interface Espectaculo {
  detonables: Detonable[];
  explosion(x: number, y: number, z: number, escala?: number): void;
  /** raspón o choque: (nx,ny,nz) = hacia dónde salen, fuerza 0..1 */
  chispas(x: number, y: number, z: number, nx: number, ny: number, nz: number, fuerza?: number): void;
  /** llamar por cuadro y por rueda trasera mientras derrapa; fuerza 0..1 */
  humoDerrape(x: number, y: number, z: number, vx: number, vz: number, fuerza: number): void;
  /** huella de cubierta: `id` único por rueda; fuerza 0 la corta. (dx,dz) = dirección de avance */
  estela(id: number, x: number, y: number, z: number, dx: number, dz: number, ancho: number, fuerza: number): void;
  polvo(x: number, y: number, z: number, vx: number, vz: number, fuerza: number): void;
  salpicadura(x: number, y: number, z: number, fuerza: number): void;
  /** frente bajo de polvo y pedregullo que barre la calle en la dirección `rumbo` y pasa por encima de los autos */
  onda(x: number, z: number, rumbo: number): void;
  /** tierra suspendida a ras de la calle, adelante del auto (`k` 0..1): lo que queda flotando después de una SÚPER. Rala y baja, nunca tapa el camino */
  neblina(x: number, y: number, z: number, rumbo: number, k: number, dt: number): void;
  /** humo y fuego de un auto destruido; llamar por cuadro */
  autoEnLlamas(x: number, y: number, z: number, dt: number): void;
  actualizar(dt: number, camara: THREE.PerspectiveCamera): void;
  /** compila materiales y sube texturas; llamar una vez con la escena completa (luces, cielo y autos) antes de largar */
  precalentar(): Promise<void>;
  reiniciar(): void;
  alSacudir?: (s: Sacudida) => void;
  alSonar?: (nombre: string, x: number, y: number, z: number, fuerza: number) => void;
  liberar(): void;
  /** para pruebas */
  fx: Fx;
}

export async function crearEspectaculo(ctx: Contexto, def: DefCircuito, pista: Pista): Promise<Espectaculo> {
  const fx = await Fx.crear(ctx, new Corredor(pista)), mats = crearMateriales(ctx.calidad.nivel === 'bajo' ? 1024 : 2048), T: Taller = { fx, mats, pista, densidad: ctx.calidad.densidad, sombras: ctx.calidad.sombras > 0, armadas: new Set() };
  { // ya están el mundo y las luces de las explosiones: se compila una sola vez, en el formato en que de verdad se dibuja (con posproceso no es la pantalla), y sin esperar, así la placa trabaja mientras se arman las trampas
    const r = ctx.render, rt = ctx.calidad.post ? new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType }) : null, antes = r.getRenderTarget(); if (rt) r.setRenderTarget(rt); void r.compileAsync(ctx.escena, ctx.camara).finally(() => rt?.dispose()); r.setRenderTarget(antes); }
  await vestirArboles(mats); const det = def.detonadores.map((d) => { const b = armar(d, T); b.reiniciar(); return b; });
  let dtU = 1 / 60; const a = fx.az, d = ctx.calidad.densidad, cerca = (x: number, z: number, r: number) => (fx.cam.x - x) ** 2 + (fx.cam.z - z) ** 2 < r * r, azar = (porSeg: number) => a.n() < porSeg * dtU * (0.4 + 0.6 * d);
  /** piso de tierra de la Reserva (mismo tramo que pinta el mundo); el resto es asfalto */
  const tierra = (x: number, z: number) => (def.id === 'costanera_lagos' ? x > -2190 && x < -1712 && z > -130 && z < 140 && x + z * 0.6 < -1740 : def.id === 'puerto_madero_diques' && x > 552 && z > 168 && z < 692);
  const esp: Espectaculo = {
    detonables: det, fx,
    explosion: (x, y, z, e = 1) => fx.explosion(x, y, z, e),
    chispas(x, y, z, nx, ny, nz, f = 0.5) { if (!cerca(x, z, 120)) return; const n = Math.ceil(12 * f * (0.4 + 0.6 * d)); for (let i = 0; i < n; i++) { const v = a.r(4, 15) * (0.5 + f); fx.chis.emitir(x, y, z, (nx + a.s() * 0.6) * v, (ny + a.r(0, 0.7)) * v * 0.6, (nz + a.s() * 0.6) * v, a.r(0.2, 0.7), 13, 7, 2.6, 0.018 * a.r(0.7, 1.5)); } },
    humoDerrape(x, y, z, vx, vz, f) {
      if (f > 0.35 && cerca(x, z, 60) && !tierra(x, z) && azar(62 * f)) { // chispitas rasantes: salen para atrás pegadas al piso y se apagan enseguida
        const q = Math.hypot(vx, vz) || 1, n = d > 0.5 ? 3 : 1; for (let i = 0; i < n; i++) { const k = a.r(0.03, 0.17), w = a.s() * 1.3; fx.chis.emitir(x + a.s() * 0.1, y + 0.05, z + a.s() * 0.1, vx * k - (vz / q) * w, a.r(0.5, 2.1), vz * k + (vx / q) * w, a.r(0.09, 0.24), 10, 4.6, 1.2, 0.009 * a.r(0.7, 1.5)); }
      } // estela baja y corta: nace detrás de la rueda, casi no acompaña al auto y se va en menos de 1 s
      if (f < 0.05 || !cerca(x, z, 90) || !azar((cerca(x, z, 35) ? 48 : 18) * f)) return; const t = tierra(x, z), v = Math.hypot(vx, vz) || 1, g = a.r(0.6, 0.68), l = a.r(0.2, 0.2 + v * 0.03), e = -a.r(2.5, 5) / v;
      fx.vol.emitir(POLVO, x - (vx / v) * l + a.s() * 0.12, y + 0.08, z - (vz / v) * l + a.s() * 0.12, vx * e + a.s() * 0.5, a.r(0.1, 0.4), vz * e + a.s() * 0.5, a.r(0.4, 0.85), 0.5, a.r(1.5, 2.5), a.r(20, 30), 60, t ? 0.5 : g * 0.84, t ? 0.37 : g, t ? 0.27 : g * 1.3, (t ? 0.17 : 0.16) * (ctx.calidad.post ? 1 : 0.7) * f, 0, 1.2, 0.1);
    },
    estela: (id, x, y, z, dx, dz, w, f) => fx.marcas.huella(id, x, y, z, dx, dz, w, f),
    polvo(x, y, z, vx, vz, f) { if (!cerca(x, z, 90) || !azar(10 * f)) return; fx.vol.emitir(POLVO, x, y + 0.12, z, vx * 0.05 + a.s() * 0.6, a.r(0.1, 0.4), vz * 0.05 + a.s() * 0.6, a.r(0.5, 0.9), 0.5, a.r(1.4, 2.1), 10, 50, 0.5, 0.4, 0.3, 0.24 * f, 0, 2, 0.1); },
    salpicadura: (x, y, z, f) => fx.agua(x, y, z, 1 + f, 5 + 8 * f, 5 + 9 * f, 2 + 4 * f),
    onda(x, z, rumbo) {
      const s = Math.sin(rumbo), c = Math.cos(rumbo), n = Math.ceil(105 * (0.35 + 0.65 * d)); // dos frentes seguidos, ralos arriba: se atraviesan sin perder la calle de vista
      for (let i = 0; i < n; i++) { const w = a.s() * 17, v = a.r(34, 58), alto = a.n(), T = a.r(1.8, 3.8), k = a.r(0.85, 1.1); fx.vol.emitir(POLVO, x + c * w, 0.4 + alto * 4.2, z - s * w, s * v + a.s() * 2, a.r(0.2, 1.8), c * v + a.s() * 2, a.r(1.3, 2.3), T, T * 2.4, a.r(4, 12), 54, 0.36 * k, 0.335 * k, 0.3 * k, 0.5 - 0.2 * alto, 0, 0.35, 0.1, a.r(0, 0.35)); }
      for (const w of [-9, -3, 3, 9]) fx.rafaga(x + c * w, 0.6, z - s * w, 16, 16, 0.9, 9, 5, 1.8, 0.03);
    },
    neblina(x, y, z, rumbo, k, dt) {
      const s = Math.sin(rumbo), c = Math.cos(rumbo); for (let n = dt * 34 * k * (0.35 + 0.65 * d); n > 0; n--) { if (n < 1 && a.n() > n) break; const f = a.r(14, 85), w = a.s() * 17, X = x + s * f + c * w, Z = z + c * f - s * w, g = a.r(0.85, 1.1), T = a.r(4, 7); fx.vol.emitir(POLVO, X, y + a.r(0.2, 2.4), Z, a.s() * 2.2, a.r(0.1, 0.9), a.s() * 2.2, a.r(2.2, 3.6), T, T * 1.9, a.r(4, 12), 54, 0.38 * g, 0.34 * g, 0.29 * g, 0.2 + 0.1 * k, 0, 0.3, 0.05, 0); }
    },
    autoEnLlamas: (x, y, z, dt) => fx.fuego(x, y + 0.5, z, 0.9, 1.9, dt, 1.3),
    actualizar(dt, cam) { dtU = dt; if (dt > 0) for (const b of det) b.actualizar(dt); fx.actualizar(dt, cam); },
    async precalentar() {
      const r = ctx.render, ocultos: THREE.Object3D[] = [], fc: THREE.Object3D[] = []; for (const b of det) { b.grupo.traverse((o) => { if (!o.visible) { ocultos.push(o); o.visible = true; } if ((o as THREE.Mesh).isMesh && o.frustumCulled) { fc.push(o); o.frustumCulled = false; } }); }
      for (const g of [fx.esc.grupo, fx.marcas.grupo]) g.traverse((o) => { if (!o.visible) { ocultos.push(o); o.visible = true; } }); const mk = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), mats.quemado); { const g = mk.geometry, n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); } mk.frustumCulled = false; ctx.escena.add(mk);
      const capas = fx.capas, vis = [fx.vol.malla.visible, fx.chis.malla.visible], n0 = fx.esc.grupo.children.map((m) => (m as THREE.InstancedMesh).count); fx.esc.grupo.children.forEach((m) => ((m as THREE.InstancedMesh).count = 1)); fx.vol.malla.visible = fx.chis.malla.visible = true; const ic = fx.vol.geo.instanceCount; fx.vol.geo.instanceCount = 1;
      const rt = ctx.calidad.post ? new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType }) : null, prev = r.getRenderTarget(); const v = r.getViewport(new THREE.Vector4());
      try { r.setRenderTarget(rt); if (!rt) r.setViewport(0, 0, 8, 8); await r.compileAsync(ctx.escena, ctx.camara); if (rt) { await r.compileAsync(capas.volumen, ctx.camara); await r.compileAsync(capas.chispas, ctx.camara); } r.setRenderTarget(rt); r.render(ctx.escena, ctx.camara); if (rt) { r.render(capas.volumen, ctx.camara); r.render(capas.chispas, ctx.camara); } } finally { r.setRenderTarget(prev); if (!rt) r.setViewport(v); rt?.dispose(); }
      for (const o of ocultos) o.visible = false; for (const o of fc) o.frustumCulled = true; mk.removeFromParent(); mk.geometry.dispose(); fx.vol.malla.visible = vis[0]; fx.chis.malla.visible = vis[1]; fx.vol.geo.instanceCount = ic; fx.esc.grupo.children.forEach((m, i) => ((m as THREE.InstancedMesh).count = n0[i]));
    },
    reiniciar() { fx.vaciar(); T.armadas!.clear(); for (const b of det) b.reiniciar(); },
    liberar() { for (const b of det) b.liberar(); fx.liberar(); mats.liberar(); },
  };
  fx.alSacudir = (s) => esp.alSacudir?.(s); fx.alSonar = (n, x, y, z, f) => esp.alSonar?.(n, x, y, z, f);
  return esp;
}
