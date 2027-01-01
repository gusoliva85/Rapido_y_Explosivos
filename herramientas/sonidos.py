#!/usr/bin/env python3
"""Arma los choques, las explosiones y la música del juego con grabaciones libres.
Uso: python3 -I herramientas/sonidos.py <carpeta con los originales de freesound, <número>.mp3> [--musica <carpeta con los temas>] [--solo <expresión>]
`--solo`: arma nada más que los que coinciden (ej. "restos|hondo|piso"). Lo que pide un original que no está en la carpeta se saltea y se avisa.
Los originales y sus licencias están en docs/CREDITOS.md. Necesita numpy y ffmpeg.
Regla 33: UNA grabación buena, casi sin tocar. Nada de fuegos artificiales estirados, puertas de auto ni saturación."""
import re, subprocess, sys, numpy as np
from pathlib import Path
SR, O = 44100, Path(sys.argv[1]); PUB = Path(__file__).resolve().parent.parent / 'cliente/public'; crudos = {}; faltan = set(); SOLO = sys.argv[sys.argv.index('--solo') + 1] if '--solo' in sys.argv else ''
def leer(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
def norm(x): return x / max(1e-9, np.abs(x).max())
def filtro(x, g):
    """filtro de fase cero; `g(f)` = ganancia por frecuencia"""
    n = len(x) + SR // 2; f = np.fft.rfftfreq(n, 1 / SR); return np.fft.irfft(np.fft.rfft(x, n, axis=0) * g(f)[:, None], n, axis=0)[:len(x)]
paso_alto = lambda fc, o=4: lambda f: (f / fc) ** o / (1 + (f / fc) ** o)
paso_bajo = lambda fc, o=4: lambda f: 1 / (1 + (f / fc) ** o)
def toma(n, desde, dura, v=1.0, cae=0.0, sostiene=0.0, golpe=True):
    """Un pedazo de la grabación `n` a velocidad `v`. `golpe`: arranca justo en el impacto. `cae`: segundos en que se apaga, después de `sostiene`."""
    if n not in crudos and not (O / f'{n}.mp3').exists(): faltan.add(n); return np.zeros((int(dura * SR), 2)) + 1e-6
    if n not in crudos: crudos[n] = leer(O / f'{n}.mp3')
    x = crudos[n][int(desde * SR):int((desde + dura) * SR)]
    if golpe: e = np.abs(x).max(1); x = x[max(0, int(np.argmax(e > e[:int(.3 * SR)].max() * .5)) - 60):]
    if v != 1: p = np.arange(int(len(x) / v)) * v; x = np.stack([np.interp(p, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    t = np.arange(len(x)) / SR
    if cae: x = x * np.exp(-np.maximum(0, t - sostiene) / cae)[:, None]
    return norm(x)
def capas(seg, *cs):
    d = np.zeros((int(seg * SR), 2))
    for x, g, t in cs: o = int(t * SR); m = min(len(x), len(d) - o); d[o:o + m] += x[:m] * g
    return d
def cuerpo(x, k):
    """Peso para parlantes chicos: a lo que está abajo de 110 Hz le agrega sus armónicos (110 a 380 Hz), que el oído escucha como el mismo grave."""
    b = filtro(x, paso_bajo(110)); m = np.abs(b).max() + 1e-9; a = filtro(np.abs(b) + .5 * np.tanh(3 * b / m) * m, lambda f: paso_alto(110)(np.maximum(f, 1)) * paso_bajo(380)(f)); r = lambda y: np.sqrt((y[:SR] ** 2).mean()) + 1e-9; return x + a * (k * r(x) / r(a))
def color(x, bajos=0.0, medios=0.0, agudos=0.0):
    """decibeles alrededor de 160 Hz, alrededor de 800 Hz y de 3 kHz para arriba"""
    L = lambda f: np.log2(np.maximum(f, 1)); return filtro(x, lambda f: 10 ** ((bajos * np.exp(-((L(f) - L(160)) / .9) ** 2) + medios * np.exp(-((L(f) - L(800)) / .9) ** 2) + agudos / (1 + (3000 / np.maximum(f, 1)) ** 3)) / 20))
def limitar(x, db):
    """Limitador con anticipo de 2 ms: sube `db` sin deformar la onda."""
    x = norm(x) * 10 ** (db / 20); w = int(.002 * SR); e = np.maximum(1, np.abs(x).max(1)); m = np.lib.stride_tricks.sliding_window_view(np.pad(e, w, 'edge'), 2 * w + 1).max(1); g = np.empty(len(m)); s, k = 1.0, np.exp(-1 / (.07 * SR))
    for i, v in enumerate(m): s = max(v, 1 + (s - 1) * k); g[i] = s
    return x / np.convolve(np.pad(g, (w // 2, w - w // 2 - 1), 'edge'), np.ones(w) / w, 'valid')[:, None]
def guardar(x, nombre, cola, sube=0.0, canales=2, kbps=128):
    if faltan: print(f'{nombre:20} no: falta el original {sorted(faltan)}'); faltan.clear(); return
    if SOLO and not re.search(SOLO, nombre): return
    x = limitar(filtro(x, paso_alto(30)), sube)
    if canales == 1: x = x.mean(1, keepdims=True)
    x = norm(x); e = np.abs(x).max(1); x = x[max(0, int(np.argmax(e > .1)) - 40):].copy(); x[:40] *= np.linspace(0, 1, 40)[:, None]; b = int(cola * SR); x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b))[:, None] ** 2; f = PUB / f'sonidos/{nombre}.mp3'; nivel = .92
    for _ in range(6):  # el mp3 corre un poco el pico: se ajusta hasta que quede cerca de 0,92
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', str(canales), '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', str(f)], input=(x * nivel).astype(np.float32).tobytes(), check=True); m = np.abs(leer(f)).max()
        if .87 <= m <= .96: break
        nivel *= (.92 / m) ** .8
    print(f'{nombre:20} {len(x) / SR:.2f} s  {f.stat().st_size // 1024} KB')
G = guardar

# --- explosiones de trampas y autos: cada una es UNA grabación entera, con su cola
G(color(cuerpo(toma(259300, 0, 5.2), .6), 2, 6, 9), 'explosion_1', 2, 4)
G(color(cuerpo(toma(132929, 0, 4.8), .4), 0, 5, 4), 'explosion_2', 1.5, 5)
G(color(toma(235968, .3, 5), 1, 1), 'explosion_3', 2)
G(color(cuerpo(toma(251401, 0, 5), .3), 3, 2, 3), 'explosion_4', 2, 4)
# --- súper: las dos más grandes
G(color(cuerpo(toma(486551, 5.62, 7.5), .4), 0, 5, 5), 'explosion_grande_1', 3, 4)
G(color(cuerpo(toma(366088, 0, 8.5), .4), 0, 6, 7), 'explosion_grande_2', 3, 5)
# --- derrumbe: explosión con escombros cayendo, y un edificio que se viene abajo
G(cuerpo(color(toma(438528, 19.2, 6.4), 2, 2, 3), .2), 'derrumbe_1', 2, 3)
G(cuerpo(color(capas(6, (toma(675967, 20.8, 6), 1, 0), (toma(712918, 0, 3), .6, 0)), 1, 1), .2), 'derrumbe_2', 2, 3)
G(color(cuerpo(toma(675740, 7.3, 5), .3), 0, 3, 3), 'terremoto_1', 2.5, 3)
G(color(cuerpo(toma(513110, .08, 5), .3), 0, 3, 2), 'super_1', 2, 2)
G(cuerpo(toma(239954, 0, 1.0, 1, .22, .1), .5), 'detonar_1', .4)
# --- choques: el golpe de cine (chapa, vidrio) apoyado en el golpe grave de un accidente real grabado desde adentro del auto
peso = lambda cae, v=.9: filtro(toma(449062, .6, 1.2, v, cae, .05), paso_bajo(420, 2))
G(color(capas(1.8, (toma(346299, 3.6, 1.8, 1, .5, .4), 1, 0), (peso(.35), .4, 0)), 2, 0, 1), 'choque_fuerte_1', .7, 5)
G(color(capas(2.3, (toma(675911, 1.18, 2.3, .95, .7, .6), 1, 0), (peso(.35, .8), 1, 0)), 5, -4, 0), 'choque_fuerte_2', .8, 4)
G(color(capas(2.5, (toma(420356, 0, 2.5, .92, .9, .3), 1, 0), (peso(.4, .75), .7, 0)), 3, 0, -3), 'choque_fuerte_3', .9, 5)
G(color(capas(1.4, (toma(438335, 14.65, 1.4, .9, .3, .3), 1, 0), (peso(.25, .95), .8, 0)), 3, 0, -4), 'choque_medio_1', .5, 4)
G(color(capas(1.2, (toma(807438, 0, .6, .85, .4, .2), 1, 0), (peso(.25), .7, 0)), 3, 0, -3), 'choque_medio_2', .5, 3)
G(color(capas(1.4, (toma(592388, 0, 1.4, .85, .3, .25), 1, 0), (peso(.25, .85), .8, 0)), 3, 0, -5), 'choque_medio_3', .5, 4)
# toque entre autos: un topetazo sordo de paragolpes, sin chapa ni vidrio. Un choque grande cortado sonaba raro, y más repetido en el pelotón
for i, (n, d, v, b) in enumerate([(807438, 0, .95, .85), (592388, 0, .9, .95), (438335, 14.65, .95, .9)], 1):
    G(color(capas(.45, (filtro(toma(n, d, .45, v, .07, .04), paso_bajo(1300, 3)), 1, 0), (peso(.08, b), .7, 0)), 2, 0, 0), f'choque_leve_{i}', .2, 1, 1, 96)
# --- contra la pared: la chapa que se hunde manda; atrás, el hormigón del muro y el golpe grave del accidente real, los tres clavados en el mismo instante.
# Con más grave suena a bombo, con más cola suena a tacho que rueda. Lo que sigue al golpe es el raspón (`rozar` en audio.ts), no parte de la grabación.
MURO = ((6.27, .55, .4, -3), (4.18, .55, .4, -2), (11.18, .8, .35, -3))  # segundo de la grabación de hormigón, su volumen, el del golpe grave, agudos
def pared(n, d, k, seg, v, vm, cae, sost, cm, cp, gp, vp):
    mu, gm, g, ag = MURO[k]; return color(capas(seg, (toma(n, d, seg, v, cae, sost), 1, 0), (filtro(toma(438323, mu, 1.6, vm, cm, .1), paso_bajo(6000, 2)), gm, 0), (peso(cp, vp), g * gp, 0)), 3.5, 0, ag)
for i, (n, d, k) in enumerate([(675261, 12.92, 1), (592388, 0, 0), (346299, 3.6, 1), (420356, 0, 1), (438335, 14.6, 0)], 1): G(pared(n, d, k, 1.8, .95, .95, .5, .35, .45, .3, 1, .9), f'pared_fuerte_{i}', .5, 4)
for i, (n, d, k) in enumerate([(592388, 0, 2), (807438, 0, 0), (420356, 0, 2), (346299, 3.6, 1), (592388, 0, 1), (807438, 0, 2)], 1): G(pared(n, d, k, 1.1, 1.02, 1.02, .25, .18, .28, .2, .8, 1), f'pared_media_{i}', .3, 3)
for i, (n, d, k) in enumerate([(807438, 0, 0), (592388, 0, 1), (420356, 0, 0), (807438, 0, 2), (592388, 0, 2)], 1): G(pared(n, d, k, .7, 1.1, 1.1, .13, .1, .15, .12, .7, 1.1), f'pared_leve_{i}', .25, 2, 1, 96)
# --- fierro pesado que se retuerce (acompaña a las trampas), cosas enormes que caen al piso, y vidrio
for i, (n, d, s, v) in enumerate([(420356, 0, 2.6, .72), (592388, 0, 2.4, .7), (438335, 14.65, 1.7, .75)], 1): G(color(capas(s, (toma(n, d, s, v, .8, .5), 1, 0), (peso(.4, .75), .5, 0)), 3, 0, -4), f'metal_{i}', .8, 3)
G(color(capas(2, (toma(438323, 37.9, 2, .85, .5, .3), 1, 0), (peso(.4, .7), .6, 0)), 3, 1, 0), 'golpe_1', .8, 3)
G(color(capas(2, (toma(438323, 13.2, 2, .85, .5, .3), 1, 0), (peso(.4, .65), .6, 0)), 2, 3, 2), 'golpe_2', .8, 3)
G(color(toma(648134, 0, 2.6, 1, .8, .5), 0, 0, -3), 'vidrio_1', .8, 2); G(color(toma(592388, .02, 1.6, 1.1), 0, 0, 0), 'vidrio_2', .6, 2)
G(cuerpo(color(toma(212689, 0, 2.8), 0, 3, 2), .1), 'agua_1', .8, 2); G(color(toma(442773, 0, 2.1), 2), 'agua_2', .6, 2)
G(color(peso(.2, .7), 2), 'aterrizaje_1', .3, 2, 1, 96)
# --- raspón: chapa contra chapa, y el bucle que suena mientras el auto va pegado a la pared
for i, d in enumerate((2.93, 6.0), 1): G(color(toma(675850, d, 1.1, .85, .35, .3), 3, 0, -6), f'raspon_{i}', .4, 3, 1, 96)
def bucle(x, nombre, sr=SR, mezcla=.6):
    """Bucle sin costura, en FLAC: el mp3 agrega un silencio y se nota la vuelta."""
    m = int(mezcla * SR); u = np.linspace(0, 1, m)[:, None]; y = x[:-m].copy(); y[:m] = y[:m] * np.sqrt(u) + x[-m:] * np.sqrt(1 - u); y = limitar(filtro(np.concatenate([y] * 3), paso_alto(40)), 6)[len(y):2 * len(y)]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-ar', str(sr), '-sample_fmt', 's16', '-c:a', 'flac', str(PUB / f'sonidos/bucle_{nombre}_1.flac')], input=(norm(y.mean(1)) * .8).astype(np.float32).tobytes(), check=True); print(f'bucle_{nombre}  {len(y) / SR:.2f} s')
toma(675850, 0, .1)
if not faltan and re.search(SOLO, 'bucle_raspado'): bucle(color(crudos[675850][int(5.1 * SR):int(8.7 * SR)], 3, 0, -8), 'raspado')
faltan.clear()
# --- capas del choque (regla 195). El golpe sigue siendo UNA grabación: `hondo` va en el mismo instante pero sólo con lo que está abajo de 130 Hz, y los `restos` entran después, cuando el golpe ya se oyó.
for i, (v, cae) in enumerate([(.7, .22), (.6, .3), (.8, .17)], 1): G(filtro(toma(449062, .6, 1.2, v, cae, .05), paso_bajo(130, 4)), f'hondo_{i}', .3, 2, 1, 96)
def restos(n, desde, seg, v=1., cae=.35, sost=.25, alto=180, db=0): return color(filtro(toma(n, desde, seg, v, cae, sost), paso_alto(alto)), 0, 0, db)
for i, a in enumerate([(703248, .9, 1.5, 1, .4, .3), (530209, .25, 1.3, .82, .35, .5, 180, -3), (703247, 1.1, 1.6, 1.08, .4, .3), (675911, 3.15, 1.3, .95, .35, .3)], 1): G(restos(*a), f'restos_chapa_{i}', .5, 2, 1, 96)
for i, a in enumerate([(675854, 3.45, 1.4, 1, .4, .4), (675854, .2, 1.3, 1.06, .35, .35), (675854, 1.45, 1.4, .94, .4, .35)], 1): G(restos(*a, 300, -3), f'restos_vidrio_{i}', .5, 1, 1, 96)
for i, a in enumerate([(655368, 2.25, 1.5, .9, .4, .5), (655368, 3.1, 1.4, 1, .4, .4), (655368, 4.1, 1.3, .85, .35, .4)], 1): G(restos(*a, 120, -3), f'restos_piedra_{i}', .5, 2, 1, 96)
for i, a in enumerate([(66780, 0, 1.1, .85, .3, .3), (856631, 0, 1.1, .8, .35, .4), (66780, 0, 1.0, 1.05, .25, .25)], 1): G(restos(*a, 120, -2), f'restos_madera_{i}', .4, 2, 1, 96)
for i, a in enumerate([(321671, .6, 1.0, 1.2, .25, .2), (321671, 9.1, 1.0, 1.1, .25, .25), (321671, 4.0, .9, 1.3, .25, .2)], 1): G(restos(*a, 250, 0), f'restos_hojas_{i}', .4, 2, 1, 96)
# --- más versiones de cada golpe, para que no se repitan: los otros impactos de las mismas grabaciones
G(color(capas(1.5, (toma(675911, 2.75, 1.5, .97, .45, .35), 1, 0), (peso(.35, .85), .8, 0)), 4, -2, -1), 'choque_fuerte_4', .6, 4)
G(color(capas(1.7, (toma(346299, 3.6, 1.7, .86, .45, .35), 1, 0), (peso(.35, .75), .7, 0)), 4, -1, -2), 'choque_fuerte_5', .7, 4)
G(color(capas(1.3, (toma(675911, 3.7, 1.3, .9, .3, .25), 1, 0), (peso(.25, .9), .7, 0)), 3, 0, -4), 'choque_medio_4', .5, 4)
G(color(capas(1.2, (toma(420356, 0, 1.2, 1.06, .28, .2), 1, 0), (peso(.25, 1), .8, 0)), 3, 0, -5), 'choque_medio_5', .5, 4)
for i, (n, d, v, b) in enumerate([(675911, 3.7, .95, .9), (420356, 0, 1, 1)], 4): G(color(capas(.45, (filtro(toma(n, d, .45, v, .07, .04), paso_bajo(1300, 3)), 1, 0), (peso(.08, b), .7, 0)), 2, 0, 0), f'choque_leve_{i}', .2, 1, 1, 96)
for i, (v, cae) in enumerate([(.62, .22), (.8, .18)], 2): G(color(peso(cae, v), 2), f'aterrizaje_{i}', .3, 2, 1, 96)
# --- pisos: cubiertas reales sobre ripio y sobre adoquín, y pasto que se aplasta. Se aplanan para que el bucle no suba y baje
def parejo(x): e = np.sqrt(np.maximum(filtro((x ** 2).mean(1, keepdims=True).repeat(2, 1), lambda f: 1 / (1 + (f / 1.2) ** 4)), 1e-9)); return x / e
if re.search(SOLO, 'piso_bucle'):
    for n, a, b, nom, alto, bajo in ((251662, 4, 8.6, 'tierra', 90, 7000), (528562, 4.6, 8.8, 'adoquin', 70, 7000)):
        toma(n, 0, .1)
        if not faltan: bucle(filtro(parejo(crudos[n][int(a * SR):int(b * SR)]), lambda f: paso_alto(alto)(np.maximum(f, 1)) * paso_bajo(bajo)(f)), nom, 22050)
        faltan.clear()
    toma(321671, 0, .1)
    if not faltan: L = int(4.2 * SR); bucle(filtro(parejo(sum(crudos[321671][int(d * SR):int(d * SR) + L] for d in (.3, 4.1, 7.7, 9.9, 13.2, 15.6))), lambda f: paso_alto(200)(np.maximum(f, 1)) * paso_bajo(8000)(f)), 'pasto', 22050)  # seis pasadas encimadas: se borran las pisadas
    faltan.clear()
if '--musica' in sys.argv:
    M = Path(sys.argv[sys.argv.index('--musica') + 1])  # nivel parejo entre temas; los puntos de vuelta están en cliente/src/audio/musica.ts
    for n, f in (('adrenalina', 'm_hyper.wav'), ('pulso', 'm_dnb.mp3'), ('epica', 'm_boss.wav'), ('suspenso', 'm_perpetual.mp3')):
        x = leer(M / f); x *= .11 / np.sqrt((x ** 2).mean()); x = np.where(np.abs(x) > .8, np.sign(x) * (.8 + .18 * np.tanh((np.abs(x) - .8) / .18)), x)
        if n == 'epica': x = np.concatenate([x, x[:SR * 2]])  # es un bucle entero: se le repite el principio para dar la vuelta lejos del borde
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', str(PUB / f'musica/{n}.mp3')], input=x.astype(np.float32).tobytes(), check=True); print(n, len(x) / SR, np.abs(x).max())
