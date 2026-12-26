// Aspecto de los pilotos: los que se eligen, los rivales y el código corto que viaja por la red y se guarda. Módulo puro.
export interface Aspecto { cuerpo: 'm' | 'f'; piel: number; pelo: number; tinte: number; barba: number; ojos: number; buzo: number; colores: number }
export interface Piloto { id: string; nombre: string; frase: string; aspecto: Aspecto }

export const PIELES = [0xe0ab88, 0xd29a72, 0xc2875c, 0xac7049, 0x965c39, 0x744428, 0x54301d];
export const PELOS: { id: string; nombre: string }[] = [{ id: '', nombre: 'Rapado' }, { id: 'Buzzed', nombre: 'Corto' }, { id: 'SimpleParted', nombre: 'Con raya' }, { id: 'BuzzedFemale', nombre: 'Al ras' }, { id: 'Long', nombre: 'Largo' }, { id: 'Buns', nombre: 'Rodetes' }];
export const TINTES: [string, number][] = [['Negro', 0x14100e], ['Castaño oscuro', 0x33201a], ['Castaño', 0x5a3823], ['Rubio', 0xc79a55], ['Platinado', 0xe2d5bb], ['Colorado', 0xa53f1b], ['Canoso', 0x8d8c8a], ['Celeste', 0x3d9ad1], ['Rosa', 0xd2527f], ['Verde', 0x3f9a55]];
export const OJOS: [string, number][] = [['Marrones', 0x5a3216], ['Miel', 0x9a6a26], ['Verdes', 0x4c7d4a], ['Celestes', 0x4f8dc0], ['Grises', 0x7c8a94]];
export const BUZOS = ['Clásico', 'Banda', 'Flechas', 'Rayas', 'Mitades', 'Panal'];
/** [nombre, base, segundo, detalle] */
export const COLORES: [string, number, number, number][] = [
  ['Rojo y blanco', 0xb3121c, 0xe9e6df, 0x15161a], ['Celeste y blanco', 0x4aa3dc, 0xf0efe9, 0xe7b43a], ['Negro y dorado', 0x141518, 0x2a2c31, 0xd9a02c], ['Azul y amarillo', 0x123a86, 0xf0b81c, 0xe9e6df], ['Verde y blanco', 0x0e6a45, 0xe9e6df, 0xd9a02c], ['Naranja y negro', 0xe05a12, 0x17181b, 0xefece4],
  ['Blanco y rojo', 0xe6e3dc, 0xb3121c, 0x17223f], ['Violeta y turquesa', 0x4b2391, 0x19b7b0, 0xf0efe9], ['Gris y lima', 0x3d4249, 0x9ad11f, 0x111214], ['Rosa y azul', 0xd63a7c, 0x1a2350, 0xf2e9df]];
const A = (cuerpo: 'm' | 'f', piel: number, pelo: number, tinte: number, barba: number, ojos: number, buzo: number, colores: number): Aspecto => ({ cuerpo, piel, pelo, tinte, barba, ojos, buzo, colores });

export const PILOTOS: Piloto[] = [
  { id: 'nico', nombre: 'Nico Ferreyra', frase: 'Aprendió a manejar en la General Paz, a las seis de la tarde.', aspecto: A('m', 1, 2, 2, 0, 0, 0, 0) },
  { id: 'cande', nombre: 'Cande Ibarra', frase: 'Frena tarde, habla poco y nunca pide paso.', aspecto: A('f', 2, 4, 1, 0, 2, 1, 1) },
  { id: 'tucu', nombre: 'El Tucu Paz', frase: 'Si hay banquina, hay lugar.', aspecto: A('m', 3, 1, 0, 1, 0, 5, 2) },
  { id: 'juli', nombre: 'Juli Sandoval', frase: 'Campeona de karting a los doce. Insoportable desde entonces.', aspecto: A('f', 0, 5, 5, 0, 3, 2, 7) },
  { id: 'vasco', nombre: 'El Vasco Olazábal', frase: 'Treinta años de TC y ninguno de paciencia.', aspecto: A('m', 0, 2, 6, 1, 3, 3, 3) },
  { id: 'abril', nombre: 'Abril Quiroga', frase: 'Mecánica de día, problema de noche.', aspecto: A('f', 5, 3, 0, 0, 0, 4, 5) },
  { id: 'malevo', nombre: 'Malevo Díaz', frase: 'La pared le tiene miedo.', aspecto: A('m', 5, 0, 0, 1, 1, 5, 8) },
  { id: 'luz', nombre: 'Luz Benítez', frase: 'Dice que no fue. Fue.', aspecto: A('f', 1, 4, 4, 0, 4, 3, 9) },
];
/** los rivales de siempre, con la cara que promete el apodo */
export const RIVALES: Record<string, Aspecto> = {
  Tano: A('m', 1, 2, 0, 1, 0, 0, 4), 'La Colo': A('f', 0, 4, 5, 0, 2, 2, 6), Chelo: A('m', 2, 1, 2, 0, 1, 3, 1), Pipa: A('m', 2, 0, 0, 1, 0, 4, 5), 'Negra Sosa': A('f', 4, 5, 0, 0, 0, 1, 3),
  Turco: A('m', 3, 1, 0, 1, 0, 5, 2), Rulo: A('m', 1, 2, 1, 0, 2, 2, 8), Mirta: A('f', 1, 3, 6, 0, 1, 0, 9), Cachito: A('m', 2, 2, 6, 1, 0, 1, 0), 'La Rusa': A('f', 0, 4, 3, 0, 3, 4, 7) };

const CAMPOS = ['piel', 'pelo', 'tinte', 'barba', 'ojos', 'buzo', 'colores'] as const;
const TOPES = { piel: PIELES.length, pelo: PELOS.length, tinte: TINTES.length, barba: 2, ojos: OJOS.length, buzo: BUZOS.length, colores: COLORES.length };
/** ocho letras: cuerpo y siete cifras, por ejemplo «m1220000» */
export const codificar = (a: Aspecto) => a.cuerpo + CAMPOS.map((k) => a[k].toString(36)).join('');
/** lee un código, un id de piloto o cualquier cosa rara que llegue por la red: siempre devuelve un aspecto válido */
export function decodificar(c: string | undefined): Aspecto {
  const p = PILOTOS.find((x) => x.id === c); if (p) return { ...p.aspecto }; const b = { ...PILOTOS[0].aspecto }; if (!c || !/^[mf][0-9a-z]{7}$/.test(c)) return b;
  b.cuerpo = c[0] as 'm' | 'f'; CAMPOS.forEach((k, i) => { const v = parseInt(c[i + 1], 36); b[k] = v < TOPES[k] ? v : 0; }); return b;
}
/** el piloto guardado y su aspecto con los retoques; `retoques` es la lista «id:código» de guardado.progreso.aspectos */
export function pilotoGuardado(id: string, retoques: string): { piloto: Piloto; codigo: string; tocado: boolean } { const p = PILOTOS.find((x) => x.id === id) ?? PILOTOS[0], c = new RegExp(`(?:^|,)${p.id}:([mf][0-9a-z]{7})(?:,|$)`).exec(retoques)?.[1], b = codificar(p.aspecto); return { piloto: p, codigo: c ? codificar(decodificar(c)) : b, tocado: !!c && c !== b }; }
export const retocar = (id: string, codigo: string | null, retoques: string) => [...retoques.split(',').filter((x) => x && !x.startsWith(id + ':')), ...(codigo ? [`${id}:${codigo}`] : [])].join(',');
/** aspecto de un rival por su nombre; a los desconocidos les toca siempre el mismo */
export function aspectoRival(nombre: string): Aspecto { const r = RIVALES[nombre]; if (r) return r; let h = 7; for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) >>> 0; const l = Object.values(RIVALES); return l[h % l.length]; }
