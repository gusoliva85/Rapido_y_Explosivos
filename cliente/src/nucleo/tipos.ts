// CONTRATOS COMPARTIDOS. Convención: metros, y arriba, x=este, z=sur.
// Un auto con rumbo `rumbo` mira hacia (sin(rumbo), 0, cos(rumbo)).
import type * as THREE from 'three';

export type NivelCalidad = 'bajo' | 'medio' | 'alto' | 'ultra';
export interface Calidad {
  nivel: NivelCalidad;
  /** multiplicador de resolución ya limitado por devicePixelRatio */
  escala: number;
  sombras: 0 | 1024 | 2048 | 4096;
  /** 0..1: densidad de partículas, escombros y utilería */
  densidad: number;
  distancia: number; // plano lejano útil / niebla (m)
  post: boolean;
}
export interface Contexto {
  render: THREE.WebGLRenderer;
  escena: THREE.Scene;
  camara: THREE.PerspectiveCamera;
  calidad: Calidad;
}

// ---------- Circuitos ----------
export type IdZona = 'puerto_madero' | 'aeroparque' | 'mercado_central' | 'parque_ciudad' | 'villa_31' | 'caballito' | 'nueve_julio' | 'costanera' | 'tigre';
export type Horario = 'amanecer' | 'dia' | 'atardecer' | 'noche';
/** [x, z, ancho?, altura?, inclinación?]; si se omiten, se heredan ancho del punto anterior y altura 0. Inclinación: cuánto sube el piso por cada metro hacia la derecha (losas torcidas) */
export type PuntoRuta = [number, number, number?, number?, number?];
/** agujero en el piso: entre qué puntos del camino, y de qué a qué costado (metros desde el eje, + = derecha). El que pasa por arriba se cae y se destruye */
export type DefPozo = { de: [number, number]; a: [number, number]; izq: number; der: number };
export interface DefRutaAlterna {
  id: string;
  nombre: string;
  puntos: PuntoRuta[]; // arranca y termina SOBRE la ruta principal
  abierta: boolean; // estado al largar
  /** tramos sin piso (saltos), de punto a punto en planta */
  vacios?: [[number, number], [number, number]][];
  /** pedazos de piso que faltan, sin ocupar todo el ancho: se esquivan */
  pozos?: DefPozo[];
  /** donde la calle se parte y se salta, pero abajo hay derrumbe y no vacío: es sólo aspecto */
  labio?: [[number, number], [number, number]][];
  /** ramal de otra alterna: se abre junto con ella, y sus puntas caen sobre ESA ruta (cubierta o bodega: elige el que maneja) */
  sobre?: string;
  /** tramos que arma el módulo de efectos (adentro de la torre, arriba del barco): el mundo no dibuja ahí ni piso ni barreras */
  propios?: [[number, number], [number, number]][];
}
export type TipoDetonador =
  | 'camion_cisterna' | 'camion_troncos' | 'colectivo_cruza' | 'arbol' | 'puente' | 'pasarela' | 'colectivo' | 'grua_carga' | 'fachada' | 'estacion_servicio' | 'helicoptero'
  | 'contenedores' | 'abre_atajo' | 'torre_cae' | 'carguero' | 'losa' | 'tanque' | 'velero' | 'cuelga' | 'grua_bordo' | 'silo' | 'marquesina' | 'pantalla' | 'kiosco' | 'vagon' | 'andamio' | 'palmera' | 'campanario' | 'obelisco_cae' | 'torre_inglesa' | 'rosada_cae' | 'autopista_cae' | 'planetario_abre' | 'lagos_rompe' | 'avion_cae' | 'grua_cae'
  | 'carrito' | 'cloacas' | 'pirotecnia' | 'cano_maestro' | 'pajonal' | 'transformador' | 'barriles'
  | 'tren_tigre' | 'vuelta_mundo' | 'lancha_almacen';
export interface DefDetonador {
  id: string;
  tipo: TipoDetonador;
  /** 1 = común (gasta 1 carga) · 2 = SÚPER (gasta las 3 y cambia el recorrido) */
  nivel: 1 | 2;
  nombre: string;
  /** posición del objeto en planta y hacia dónde cae/actúa (rumbo) */
  x: number; z: number; rumbo: number;
  /** punto de la ruta principal donde pega, en planta */
  objetivo: [number, number]; /** SÚPER: metros que pueden faltar hasta el desvío en el momento del golpe, mínimo y máximo, para que se la vea de frente (si no, valen los de siempre) */ vista?: [number, number]; /** SÚPER: la misma cuenta, pero para el que la tira. Con negativos se puede activar más cerca del desvío: el golpe lo agarra ya metido en el camino nuevo. Para las que tienen lo roto lejos del desvío (si no, `vista`) */ propia?: [number, number];
  /** ruta sobre la que actúa; si se omite, la principal. Las de una alterna existen recién cuando la SÚPER la abre */
  ruta?: string;
  /** losa: se hace cascotes al pegar en vez de quedar atravesada (para techos en plena curva, donde un resto sería una trampa ciega) */ seDeshace?: boolean;
  /** nivel 2 / abre_atajo: ruta que se habilita y tramo principal que queda cortado (en planta: desde, hasta) */
  abreRuta?: string;
  corta?: [[number, number], [number, number]];
}
export interface DefCircuito {
  /** metros que se le descuentan al lugar que buscan los rivales por delante de la persona. Es para vueltas largas de una sola pasada, donde no hay una segunda para recuperar */ holgura?: number; /** cuánto más rápido (parte de la velocidad) pueden ir los rivales para volver cuando quedan atrás. Para pistas cortas y cargadas de trampas, donde no hay calle para recuperar lo que pierden */ apuro?: number; /** cuánto pesa lo que el difícil suma por encima de 0,6 (1 = todo). Para pistas muy enroscadas, donde los rivales no pierden nada en las curvas y una persona sí */ bravura?: number; /** los mismos dos ajustes cuando no hay meta (eliminación): son pocos segundos y quedar atrás te saca */ sinMeta?: { holgura: number; apuro: number };
  id: string;
  zona: IdZona;
  nombre: string;
  cerrado: boolean;
  principal: PuntoRuta[];
  alternas: DefRutaAlterna[];
  detonadores: DefDetonador[];
  /** círculos [x,z,radio] que el mundo debe dejar vacíos: los ocupa el módulo de efectos */
  despejar: [number, number, number][];
  largada: [number, number];
}

// ---------- Datos OSM compactados (datos/osm/*.json -> cliente/public/mapas/) ----------
export interface DatosOSM {
  id: IdZona; origen: { lat: number; lon: number }; limites: [number, number, number, number];
  edificios: { p: number[]; h: number; min: number; t: string; n?: string }[]; // p = [x,z,x,z...]
  calles: { p: number[]; t: string; n?: string; c: number; a: number; u: number; puente: number; capa: number; tunel: number }[];
  agua: { p: number[]; n?: string }[];
  verdes: { p: number[]; t: string; n?: string }[];
  vias: { p: number[]; t: string }[];
  pistasAereas: { p: number[]; t: string; n?: string; a: number }[];
  costa: number[][];
  arboles: number[];
  hitos: { p: number[]; n: string; t: string }[];
  otros: { p: number[]; t: string; n?: string }[];
}

// ---------- Autos ----------
export type Rango = 'bueno' | 'muy_bueno' | 'excelente' | 'super';
export interface DefAuto {
  id: string;
  nombre: string;
  rango: Rango;
  modelo: string; // archivo en /modelos/autos/*.glb
  velMax: number; // m/s
  aceleracion: number; // m/s² a baja velocidad
  agarre: number; // 0.7..1.3
  derrape: number; // facilidad para entrar y sostener derrape, 0..1
  masa: number; // kg: decide quién empuja a quién
  resistencia: number; // 0..1: aguanta ondas expansivas
  colores: number[];
  /** se desbloquea con esta cantidad de créditos de temporada */
  desbloqueo: number;
  descripcion: string;
}
export interface Entrada { acelerar: number; frenar: number; direccion: number /* -1 izq .. 1 der */; derrape: boolean }
/** Estado físico puro (sin THREE): lo comparten jugador, IA y autos remotos. */
export interface EstadoAuto {
  x: number; y: number; z: number;
  rumbo: number; cabeceo: number; rolido: number;
  vx: number; vy: number; vz: number;
  velRumbo: number;
  direccion: number; // ángulo actual de ruedas -1..1
  enPiso: boolean;
  derrapando: number; // 0..1
  rebufo: number; // 0..1
  freno: number; aceleracion: number;
  ruta: string; s: number; sPrincipal: number; lateral: number;
  /** 0 = andando; >0 = destruido, segundos que faltan para reaparecer */
  destruido: number;
  invulnerable: number;
}
export interface AutoVisual {
  grupo: THREE.Group;
  actualizar(e: EstadoAuto, dt: number): void;
  destruir(): void; // aspecto calcinado
  reparar(): void;
  liberar(): void;
}

// ---------- Detonaciones ----------
/** Zona letal/onda relativa al inicio de la detonación. Determinista: igual en todos los clientes. */
export interface Peligro { x: number; z: number; radio: number; desde: number; hasta: number; tipo: 'letal' | 'onda'; fuerza: number }
export interface Alcance { x: number; z: number; radio: number }
/** Resto sólido que queda en la calzada (caja orientada). `largo` va en el sentido del rumbo; `desde` = segundos desde el disparo en que ya está quieto y choca. */
export interface Obstaculo { x: number; z: number; rumbo: number; largo: number; ancho: number; alto: number; desde: number }
export interface Detonable {
  def: DefDetonador;
  /** s del impacto sobre su propia ruta (`def.ruta`, o la principal) */
  s: number;
  usado: boolean;
  duracion: number;
  /** segundos de aviso (la trampa tiembla y se marca el piso) antes del estallido. 0 en las súper */
  aviso?: number;
  /** a qué velocidad corre ese aviso: la lógica lo estira o lo acorta para que el golpe coincida con el auto al que se le tiró. 1 = normal */
  ritmo?: number;
  /** segundos propios desde el disparo, ya con el ritmo aplicado; lo lleva la lógica */
  reloj?: number;
  /** auto al que le está dirigida y cómo le va: 'pleno' le cae encima, 'esquiva' se corre y como mucho lo sacude la onda, 'tarde' ya pasó y le cae atrás */
  blanco?: EstadoAuto | null; destino?: 'pleno' | 'esquiva' | 'tarde'; /** dónde (s de la principal, metros a la derecha del eje) y cuándo (segundos propios) lo agarra */ cita?: { s: number; lateral: number; t: number };
  peligros: Peligro[];
  /** pedazos sueltos que se cruzan en el camino de una SÚPER: con cuánta velocidad queda el auto (1 = no tocó nada) */ tropezar?(e: { x: number; y: number; z: number; vx: number; vz: number }): number;
  /** barre la calle de lado a lado: +1 o -1 es el lado (derecha o izquierda) que queda libre cuando termina de pasar */
  barre?: number;
  /** lo que queda prendido fuego se puede volver a volar: `recargar` lo deja listo en el lugar, sin moverse de nuevo */
  repetible?: boolean; vez?: number; recargar?(): void;
  /** lo que queda tirado en la pista: la lógica lo pasa a `pista.obstaculos` y lo saca al rearmar la trampa */
  restos?: Obstaculo[];
  /** segundo (desde el disparo) en que cambia el recorrido, si corresponde */
  cambiaRutaEn?: number;
  /** SÚPER: segundo del impacto contra el piso. Ahí se rompe lo del mundo, tiembla todo y la sienten todos los autos */
  golpeEn?: number; /** SÚPER: dónde destroza: el derrumbe y la calle que se parte (regla 125) */ impacto?: Alcance[]; /** cae a la salida de una curva cerrada: el margen cuenta con que van acelerando */ trasCurva?: boolean;
  disparar(): void;
  /** deja la escena en el estado final sin animar (al entrar tarde a una sala) */
  saltarAlFinal(): void;
  reiniciar(): void;
}
export interface Sacudida { x: number; y: number; z: number; fuerza: number }

// ---------- Carrera ----------
/** 'libre': recorrido sin rivales, vueltas ni meta y con la barra siempre llena. Sólo de prueba y nunca en línea (interfaz/temporadas.ts: `libreHabilitado`) */
export type Modo = 'carrera' | 'tramo' | 'eliminacion' | 'libre';
export interface ConfigCarrera {
  circuito: string; modo: Modo; vueltas: number; horario: Horario;
  auto: string; color: number; /** código de aspecto (pilotos/aspectos.ts) */ piloto: string; /** nombre del piloto elegido, para el podio */ nombrePiloto?: string;
  rivales: number; dificultad: number; // 0..1
  online?: { sala: string };
  temporada?: { temporada: number; evento: number };
}
export interface FilaPosicion { id: string; nombre: string; puesto: number; jugador: boolean; eliminado: boolean; tiempo: number; distancia: number; /** en línea: se fue antes de terminar */ abandono?: boolean; /** en línea: aspecto del piloto de esa persona */ piloto?: string }
export interface ResultadoCarrera { config: ConfigCarrera; filas: FilaPosicion[]; puesto: number; creditos: number; destrozos: number; mejorVuelta: number }
export interface EstadoHUD { /** la SÚPER ya está apretada y sale sola cuando se está llegando */ armada?: boolean; /** a cuántos destroza la SÚPER si se tira ahora */ agarra?: number;
  velocidad: number; // km/h
  energia: number; // 0..3 cargas (fraccional)
  superUsada: boolean;
  puesto: number; total: number;
  vuelta: number; vueltas: number;
  tiempo: number;
  modo: Modo;
  /** eliminación: segundos para la próxima */
  cuentaEliminacion: number;
  enPeligro: boolean; // último en eliminación
  /** detonador accionable ahora mismo, proyectado a pantalla (0..1) */
  objetivo: { nombre: string; nivel: 1 | 2; x: number; y: number; distancia: number; /** a quién le va a pegar, y cuánto queda para apretar (1 recién aparece, 0 se pasó) */ a?: string; queda?: number; /** ya llega tarde: se dispara igual pero zafa por poco */ tarde?: boolean; /** el mejor momento: no le da tiempo a reaccionar */ justo?: boolean } | null;
  /** posición en pantalla del auto del jugador (0..1): el HUD principal va pegado al auto */
  autoX: number; autoY: number;
  posiciones: FilaPosicion[];
  progreso: number; // 0..1 (modo tramo)
  contramano: boolean;
  rebufo: number; derrape: number;
  /** qué está haciendo y cuánto le dio cada cosa: el HUD lo muestra al lado del auto y lo lleva a la barra */
  acciones?: Record<Accion, EstadoAccion>;
}
/** Lo que da energía manejando bien. Cada una tiene su nombre, su color y su ícono en pantalla */
export type Accion = 'derrape' | 'rebufo' | 'salto' | 'esquive' | 'pelo' | 'destrozo' | 'sobrepaso';
export interface EstadoAccion { /** se está haciendo ahora mismo */ activa: boolean; /** cargas que dio en toda la carrera: sólo sube */ total: number; /** cargas que va a dar si termina bien (el salto, mientras está en el aire) */ previa: number }
export type TipoAviso = 'derrape' | 'rebufo' | 'salto' | 'destrozo' | 'esquive' | 'detonacion' | 'super' | 'eliminado' | 'vuelta' | 'destruido' | 'info';
