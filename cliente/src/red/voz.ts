// Voz entre las personas de una sala. El sonido va directo de una máquina a la otra (WebRTC): el servidor sólo las presenta (mensajes `voz`, `senal` y `hielo` de docs/PROTOCOLO.md).
// Para escuchar no hace falta micrófono: se abre un canal de ida y vuelta vacío, y al abrir el micrófono se le enchufa la pista sin volver a negociar.
import type { EstadoSala, Red, Senal } from './red.ts';

/** 0 no quiere voz · 1 escucha · 2 tiene el micrófono abierto */
export type NivelVoz = 0 | 1 | 2;
export type Micro = 'cerrado' | 'pidiendo' | 'abierto';
export interface AjustesVoz { activa: boolean; /** 0..1 */ volumen: number }
/** la conexión con otra persona */
interface Punta {
  id: string; /** intento: lo que llega de uno viejo se descarta */ k: number; pc: RTCPeerConnection; audio: HTMLAudioElement; canal: RTCRtpSender | null; receptor: RTCRtpReceiver | null;
  /** candidatos por mandar, de a tandas: el servidor limita los mensajes por segundo */ sale: RTCIceCandidateInit[]; tanda: ReturnType<typeof setTimeout> | undefined; /** lo que llega se atiende en orden */ cola: Promise<void>; /** marca de tiempo del último sonido visto: si no cambia, no está llegando nada */ rtp: number;
}
const HIELO: RTCIceServer[] = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }], REINTENTOS = 4, HABLA = 0.012 /* nivel desde el que se considera que está hablando */;

export class Voz {
  micro: Micro = 'cerrado'; /** no se pudo abrir el micrófono: por qué. Se borra solo a los segundos */ error = '';
  /** los que están hablando ahora mismo (mi propio id incluido) */ hablando = new Set<string>(); /** a quiénes no quiero escuchar */ callados = new Set<string>();
  /** cambió el micrófono o a quién tengo callado */ alCambiar?: () => void; /** empezó o dejó de hablar alguien */ alHablar?: () => void;
  private puntas = new Map<string, Punta>(); private fallos = new Map<string, number>(); private reintentos = new Map<string, ReturnType<typeof setTimeout>>(); private sala: EstadoSala | null = null; private pista: MediaStreamTrack | null = null; private hielo: Promise<RTCIceServer[]> | null = null; private k = 0; private hieloEn = 0;
  private reloj: ReturnType<typeof setInterval> | undefined; private oido: { ctx: AudioContext; an: AnalyserNode; b: Float32Array<ArrayBuffer> } | null = null; private ultimo = new Map<string, number>(); private pedido = 0;
  constructor(private red: Red, private ajustes: () => AjustesVoz) { red.en('senal', (s) => this.recibir(s)); }

  private get nivel(): NivelVoz { return !this.ajustes().activa ? 0 : this.micro === 'abierto' ? 2 : 1; }
  /** la que ofrece es siempre la del id menor: nunca se cruzan dos ofertas */
  private ofrezco(id: string) { return this.red.id < id; }

  /** Con cada novedad de la sala (null = salí). Compara lo que hay con lo que debería haber: si algo se perdió en el camino, se arregla solo. */
  actualizar(sala: EstadoSala | null) {
    const antes = this.sala?.codigo; this.sala = sala; const n = this.nivel;
    if (!sala || antes !== sala.codigo) { for (const id of [...this.puntas.keys()]) this.cortar(id); this.fallos.clear(); this.callados.clear(); }
    if (!sala) { this.soltarMicro(); clearInterval(this.reloj); this.reloj = undefined; return; }
    const yo = sala.jugadores.find((j) => j.id === this.red.id); if (!yo) return; if ((yo.voz ?? 0) !== n) this.red.voz(n);
    for (const id of [...this.puntas.keys()]) if (n === 0 || !sala.jugadores.some((j) => j.id === id && (j.voz ?? 0) > 0)) this.cortar(id);
    for (const j of sala.jugadores) if (j !== yo && this.debe(j.id) && !this.puntas.has(j.id) && !this.reintentos.has(j.id) && (this.fallos.get(j.id) ?? 0) <= REINTENTOS) this.empezar(j.id);
    this.reloj ??= setInterval(() => this.escuchar(), 120);
  }
  /** hay que estar conectado si los dos quieren voz y alguno tiene el micrófono abierto. Mientras nadie habla no hay conexión: así no se le muestra la dirección de internet a nadie porque sí */
  private debe(id: string) { const o = this.sala?.jugadores.find((j) => j.id === id)?.voz ?? 0, n = this.nivel; return n > 0 && o > 0 && (n === 2 || o === 2); }

  // ---- micrófono ----
  alternar() { return this.micro === 'cerrado' ? this.abrir() : Promise.resolve(this.cerrar()); }
  private async abrir() {
    this.error = ''; if (!navigator.mediaDevices?.getUserMedia) { return this.fallar('El micrófono sólo anda en la página publicada (https) o en esta misma compu. Igual podés escuchar.'); }
    const p = ++this.pedido; this.micro = 'pidiendo'; this.alCambiar?.();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }), t = s.getAudioTracks()[0];
      if (p !== this.pedido || !this.sala || this.nivel === 0) { t.stop(); if (p === this.pedido) { this.micro = 'cerrado'; this.alCambiar?.(); } return; } // se arrepintió o se fue mientras el navegador preguntaba
      this.pista = t; this.micro = 'abierto'; t.addEventListener('ended', () => { if (this.pista === t) { this.cerrar(); this.fallar('Se desconectó el micrófono.'); } });
      try { const ctx = new AudioContext(), an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(s).connect(an); this.oido = { ctx, an, b: new Float32Array(an.fftSize) }; } catch { /* sin medidor propio: se habla igual */ }
      for (const q of this.puntas.values()) void q.canal?.replaceTrack(t).catch(() => {});
    } catch (e) {
      if (p !== this.pedido) return; const n = (e as DOMException).name; this.micro = 'cerrado';
      this.fallar(n === 'NotFoundError' ? 'No encontré ningún micrófono. Igual escuchás a los demás.' : n === 'NotAllowedError' ? 'El navegador no dio permiso para el micrófono. Se cambia en el candado, al lado de la dirección.' : n === 'NotReadableError' ? 'Otro programa está usando el micrófono.' : 'No se pudo abrir el micrófono.');
    }
    this.actualizar(this.sala); this.alCambiar?.();
  }
  private fallar(t: string) { this.error = t; this.alCambiar?.(); clearTimeout(this.olvido); this.olvido = setTimeout(() => { this.error = ''; this.alCambiar?.(); }, 6000); }
  private olvido: ReturnType<typeof setTimeout> | undefined;
  private cerrar() { this.error = ''; this.soltarMicro(); this.actualizar(this.sala); this.alCambiar?.(); }
  private soltarMicro() {
    this.pedido++; this.micro = 'cerrado'; for (const q of this.puntas.values()) void q.canal?.replaceTrack(null).catch(() => {});
    this.pista?.stop(); this.pista = null; void this.oido?.ctx.close().catch(() => {}); this.oido = null; if (this.hablando.delete(this.red.id)) this.alHablar?.();
  }

  // ---- escuchar ----
  callar(id: string) { if (!this.callados.delete(id)) this.callados.add(id); this.volumen(); this.alCambiar?.(); }
  /** cambió el volumen, o si se quiere voz */
  volumen() { const v = this.ajustes().volumen; for (const p of this.puntas.values()) { p.audio.volume = Math.max(0, Math.min(1, v)); p.audio.muted = this.callados.has(p.id); } }
  opciones() { this.volumen(); if (this.nivel === 0) this.soltarMicro(); this.actualizar(this.sala); }
  private escuchar() {
    const h = performance.now(), van = this.ultimo; for (const p of this.puntas.values()) { const s = p.receptor?.getSynchronizationSources?.()[0]; if (!s || s.rtpTimestamp === p.rtp) continue; p.rtp = s.rtpTimestamp; if ((s.audioLevel ?? 0) > HABLA && !this.callados.has(p.id)) van.set(p.id, h); }
    if (this.oido) { this.oido.an.getFloatTimeDomainData(this.oido.b); let e = 0; for (const x of this.oido.b) e += x * x; if (Math.sqrt(e / this.oido.b.length) > HABLA) van.set(this.red.id, h); }
    let cambio = false; for (const [id, t] of van) { const si = h - t < 450; /* que no titile entre palabra y palabra */ if (si !== this.hablando.has(id)) { cambio = true; if (si) this.hablando.add(id); else this.hablando.delete(id); } if (!si) van.delete(id); } if (cambio) this.alHablar?.();
  }

  // ---- conexiones ----
  private servidores() {
    if (this.hielo && performance.now() - this.hieloEn < 3600000 /* las credenciales vencen */) return this.hielo; this.hieloEn = performance.now();
    return (this.hielo = new Promise<RTCIceServer[]>((ok) => { const listo = (l: RTCIceServer[]) => { clearTimeout(t); quitar(); ok(l.length ? l : HIELO); }, t = setTimeout(() => { this.hielo = null; listo([]); }, 2500), quitar = this.red.en('hielo', ({ servidores }) => listo(servidores)); this.red.pedirHielo(); }));
  }
  /** Al que ofrece le toca llamar. El otro espera, y si no lo llaman, avisa. */
  private empezar(id: string) {
    if (this.ofrezco(id)) return void this.llamar(id);
    this.luego(id, 4000, () => { if (!this.puntas.has(id) && this.debe(id)) { this.red.senal(id, { k: 0, pedir: true }); this.contar(id); } });
  }
  private luego(id: string, ms: number, f: () => void) { clearTimeout(this.reintentos.get(id)); this.reintentos.set(id, setTimeout(() => { this.reintentos.delete(id); f(); }, ms)); }
  /** otra vuelta, cada vez más espaciada */
  private contar(id: string) { const n = (this.fallos.get(id) ?? 0) + 1; this.fallos.set(id, n); if (n <= REINTENTOS) this.luego(id, 1500 * n, () => { if (this.debe(id) && !this.puntas.has(id)) this.empezar(id); }); else console.warn('[voz] no se pudo conectar con', id); }
  private async armar(id: string, k: number): Promise<Punta | null> {
    const iceServers = await this.servidores(); if (!this.sala?.jugadores.some((j) => j.id === id) || this.nivel === 0) return null; this.desarmar(id);
    const pc = new RTCPeerConnection({ iceServers }), audio = document.createElement('audio'); audio.autoplay = true; audio.setAttribute('playsinline', '');
    const p: Punta = { id, k, pc, audio, canal: null, receptor: null, sale: [], tanda: undefined, cola: Promise.resolve(), rtp: 0 }; this.puntas.set(id, p); this.volumen();
    pc.onicecandidate = (e) => { if (!e.candidate?.candidate) return; p.sale.push(e.candidate.toJSON()); p.tanda ??= setTimeout(() => { p.tanda = undefined; if (this.puntas.get(id) === p) while (p.sale.length) this.red.senal(id, { k: p.k, cand: p.sale.splice(0, 12) }); }, 250); };
    pc.ontrack = (e) => { p.receptor = e.receiver; audio.srcObject = new MediaStream([e.track]); this.sonar(audio); };
    pc.onconnectionstatechange = () => { if (this.puntas.get(id) !== p) return; if (pc.connectionState === 'connected') this.fallos.delete(id); else if (pc.connectionState === 'failed') { this.cortar(id); this.contar(id); } };
    return p;
  }
  /** el navegador puede no dejar sonar nada hasta que la persona toque algo (por ejemplo, si recargó la página) */
  private sonar(a: HTMLAudioElement) { a.play().catch(() => { const f = () => { removeEventListener('pointerdown', f, true); removeEventListener('keydown', f, true); void a.play().catch(() => {}); }; addEventListener('pointerdown', f, true); addEventListener('keydown', f, true); }); }
  private async llamar(id: string) {
    this.luego(id, 12000, () => { const p = this.puntas.get(id); if (this.debe(id) && p?.pc.connectionState !== 'connected') { this.cortar(id); this.contar(id); } }); // no contestó: de nuevo
    const p = await this.armar(id, Date.now() % 1e9 * 10 + (this.k++ % 10)); if (!p) return;
    try { p.canal = p.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender; if (this.pista) await p.canal.replaceTrack(this.pista); await p.pc.setLocalDescription(); this.red.senal(id, { k: p.k, sdp: { type: 'offer', sdp: p.pc.localDescription!.sdp } }); } catch (e) { console.warn('[voz]', e); if (this.puntas.get(id) === p) this.cortar(id); }
  }
  private recibir({ de, datos: d }: { de: string; datos: Senal }) {
    if (this.nivel === 0 || !d) return; if (d.pedir) { if (this.ofrezco(de) && this.debe(de)) void this.llamar(de); return; }
    if (d.sdp?.type === 'offer') { if (this.ofrezco(de)) return; clearTimeout(this.reintentos.get(de)); this.reintentos.delete(de); this.llega = this.llega.then(() => this.atender(de, d)); return; }
    // las candidatas pueden llegar mientras todavía se arma la respuesta: esperan su turno
    this.llega = this.llega.then(() => { const p = this.puntas.get(de); if (!p || p.k !== d.k) return; p.cola = p.cola.then(async () => { if (d.sdp?.type === 'answer' && p.pc.signalingState === 'have-local-offer') { await p.pc.setRemoteDescription(d.sdp); } for (const c of d.cand ?? []) if (p.pc.remoteDescription) await p.pc.addIceCandidate(c); }).catch((e) => console.warn('[voz]', e)); });
  }
  private llega: Promise<void> = Promise.resolve();
  private async atender(id: string, d: Senal) {
    const p = await this.armar(id, d.k); if (!p) return;
    try { await p.pc.setRemoteDescription(d.sdp!); const t = p.pc.getTransceivers()[0]; t.direction = 'sendrecv'; p.canal = t.sender; if (this.pista) await p.canal.replaceTrack(this.pista); await p.pc.setLocalDescription(); this.red.senal(id, { k: p.k, sdp: { type: 'answer', sdp: p.pc.localDescription!.sdp } }); }
    catch (e) { console.warn('[voz]', e); if (this.puntas.get(id) === p) { this.cortar(id); this.contar(id); } }
  }
  private cortar(id: string) { clearTimeout(this.reintentos.get(id)); this.reintentos.delete(id); this.desarmar(id); }
  private desarmar(id: string) {
    const p = this.puntas.get(id); if (!p) return; this.puntas.delete(id); clearTimeout(p.tanda);
    p.pc.onicecandidate = p.pc.ontrack = p.pc.onconnectionstatechange = null; p.pc.close(); p.audio.srcObject = null; if (this.hablando.delete(id)) this.alHablar?.();
  }
  /** para las pruebas */ get conexiones() { return [...this.puntas.values()].map((p) => ({ id: p.id, estado: p.pc.connectionState })); }
}
