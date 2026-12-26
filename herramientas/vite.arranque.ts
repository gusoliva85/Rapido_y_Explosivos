// La misma configuración del cliente con caché propia: así iniciar.sh convive con el servidor compartido de capturas (5199)
// sin pisarle las dependencias preparadas (Vite no deja que dos servidores compartan esa carpeta).
import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vite';
import base from '../cliente/vite.config';
export default mergeConfig(base, { cacheDir: fileURLToPath(new URL('../.ejecucion/vite', import.meta.url)) });
