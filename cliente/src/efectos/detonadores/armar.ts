import type { DefDetonador } from '../../nucleo/tipos';
import type { Base, Taller } from './base';
import { Arbol, Pasarela, Puente, Troncos } from './calle';
import { Cisterna, Colectivo, ColectivoCruza, Helicoptero } from './vehiculos';
import { Contenedores, Estacion, Fachada, Grua, Porton } from './estructuras';
import { Kiosco, Marquesina, Pantalla } from './centro';
import { Torre } from './torre';
import { Carguero } from './carguero';
import { Cuelga, GruaBordo, Losa, Silo, Tanque, Velero } from './tramos';
import { Andamio, Campanario, Palmera, Vagon } from './tramos9';
import { AutopistaCae } from './autopista';
import { AvionCae } from './avion';
import { Barriles, CanoMaestro, Carrito, Cloacas, Pajonal, Pirotecnia, Transformador } from './callejeras';
import { GruaCae } from './grua_puerto';
import { LagosRompe } from './lagos';
import { PlanetarioAbre } from './planetario';
import { LanchaAlmacen, TrenTigre, VueltaMundo } from './tigre';
import { ObeliscoCae, RosadaCae, TorreInglesaCae } from './icono';

const CLASES: Record<DefDetonador['tipo'], new (d: DefDetonador, t: Taller) => Base> = { camion_cisterna: Cisterna, camion_troncos: Troncos, colectivo_cruza: ColectivoCruza, arbol: Arbol, puente: Puente, pasarela: Pasarela, colectivo: Colectivo, grua_carga: Grua, fachada: Fachada, estacion_servicio: Estacion, helicoptero: Helicoptero, contenedores: Contenedores, abre_atajo: Porton, torre_cae: Torre, carguero: Carguero, losa: Losa, tanque: Tanque, velero: Velero, cuelga: Cuelga, grua_bordo: GruaBordo, silo: Silo, marquesina: Marquesina, pantalla: Pantalla, kiosco: Kiosco, vagon: Vagon, andamio: Andamio, palmera: Palmera, campanario: Campanario, obelisco_cae: ObeliscoCae, torre_inglesa: TorreInglesaCae, rosada_cae: RosadaCae, autopista_cae: AutopistaCae, planetario_abre: PlanetarioAbre, lagos_rompe: LagosRompe, avion_cae: AvionCae, grua_cae: GruaCae, carrito: Carrito, cloacas: Cloacas, pirotecnia: Pirotecnia, cano_maestro: CanoMaestro, pajonal: Pajonal, transformador: Transformador, barriles: Barriles, tren_tigre: TrenTigre, vuelta_mundo: VueltaMundo, lancha_almacen: LanchaAlmacen };
export const armar = (d: DefDetonador, T: Taller) => new CLASES[d.tipo](d, d.ruta ? { ...T, pista: T.pista.carril(d.ruta) } : T).cerrar(); // las de un tramo alterno trabajan sobre esa ruta
