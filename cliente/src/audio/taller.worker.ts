import { fabricar } from './taller.ts';
const yo = self as unknown as { onmessage: (e: MessageEvent<string>) => void; postMessage(m: unknown, t?: Transferable[]): void };
yo.onmessage = (e) => { const muestras = [...fabricar(e.data)]; yo.postMessage({ clave: e.data, muestras }, muestras.flatMap((m) => m.canales.map((c) => c.buffer as ArrayBuffer))); };
