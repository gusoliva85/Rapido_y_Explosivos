// Lugares de la tercera pista (De la 31 a los lagos). Cada módulo arma los suyos; acá se juntan.
import type { Animacion, Obra } from '../nueve/nueve';
import { Letreros } from '../nueve/piezas';
import { barrio } from './lamina';
import { villa } from './villa';
import { illia } from './illia';
import { playon } from './playon';
import { puerto } from './puerto';
import { laminas } from '../nueve/ferro';

export function construirCostanera(base: Omit<Obra, 'letreros'>): Animacion | null {
  const o: Obra = { ...base, letreros: new Letreros(base.bajo) }, A: (Animacion | null | void)[] = [];
  const H = barrio(o); villa(o, H); illia(o, H); playon(o, H); puerto(o, H); const J = laminas(o); J.playa.construir(J.mat, o.grupo, 'solido_lam_', !o.bajo); const ver = H.terminar(); A.push((_, cam) => ver(cam.position.x, cam.position.z));
  o.letreros.construir(o.U, o.grupo);
  const v = A.filter((a): a is Animacion => !!a); return v.length ? (dt, cam) => { for (const f of v) f(dt, cam); } : null;
}
