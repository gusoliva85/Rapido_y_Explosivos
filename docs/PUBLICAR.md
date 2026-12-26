# Cómo publicar el juego: Steam, Windows y celular

Investigación del 24/12/2026, pedida por Gustavo. Desde el 26/12 está preparado lo de Vercel (abajo); de Steam y las tiendas no hay nada implementado. Las reglas y los precios cambian: confirmarlos antes de pagar.

## Resumen
Se puede llegar a todos lados con **un solo juego**. La versión de navegador sigue siendo la original y cada tienda recibe esa misma versión dentro de un envoltorio.

| Dónde | Cómo | Costo | Dificultad |
|---|---|---|---|
| Navegador | Lo que ya tenemos, en un sitio con HTTPS | Alojamiento | Baja |
| Windows, sin tienda | Instalarlo desde Chrome o Edge (PWA) | Nada | Ya funciona, falta probarlo en Windows |
| itch.io | Subir la carpeta web en un ZIP: se juega en la página | Nada | Baja |
| Microsoft Store | PWA empaquetada con PWABuilder | Registro individual gratis | Baja |
| **Steam** | Programa de escritorio hecho con Electron | **USD 100 por juego** | Media |
| **Android** | PWA instalable; después, la misma PWA en Google Play | Nada / USD 25 una vez | Baja / media |
| iPhone | PWA con «Agregar a inicio»; App Store con Capacitor | Nada / USD 99 por año | Baja / alta |

## Vercel: preparado el 26/12/2026 (falta crear las cuentas y subirlo)

**El juego va en Vercel y las salas en un servidor chico aparte (Render).** Los dos salen del mismo repositorio.

Por qué no todo en Vercel: desde octubre acepta conexiones en vivo, pero en el plan gratis [las corta a los 5 minutos](https://vercel.com/docs/functions/websockets) y dos personas de una misma sala pueden caer en máquinas distintas, donde el código «no existe». Una carrera dura más que eso. En [Render](https://render.com/docs/free) hay una sola máquina y las conexiones no tienen tope de tiempo.

### Pasos
1. **GitHub**: subir la carpeta a un repositorio **privado**. `.gitignore` ya deja afuera lo que no va.
2. **Render** → New → Blueprint → elegir el repositorio. Lee `render.yaml` solo. Cuando pida `RYE_ORIGENES`, poner por ahora `https://*.vercel.app`. Al terminar da una dirección, por ejemplo `https://rapido-y-explosiones-salas.onrender.com`. Con `/api/salud` al final tiene que decir `"ok":true`.
3. **Vercel** → Add New → Project → elegir el repositorio. Lee `vercel.json` solo. Antes de tocar Deploy, agregar la variable `VITE_SERVIDOR` con la dirección de Render.
4. **Render** → Environment → cambiar `RYE_ORIGENES` por la dirección definitiva del juego (`https://el-nombre.vercel.app`; se pueden poner varias separadas por coma). Así ninguna otra página usa el servidor.

Desde ahí, cada cambio que se sube a GitHub se publica solo en los dos lados. **No subir cambios mientras hay gente corriendo**: el servidor de salas se reinicia y corta las carreras. Si cambia `VITE_SERVIDOR`, hay que volver a desplegar en Vercel.

### Topes (se cambian en Render → Environment, sin tocar código)
| Variable | Ahora | Qué limita |
|---|---|---|
| `RYE_MAX_SALAS` | 6 | salas prendidas a la vez, abiertas o con código (48 personas) |
| `RYE_SALAS_POR_IP` | 2 | salas armadas desde una misma conexión a internet |

Además: una sala por persona, 8 por sala, la que nadie toca por 15 minutos se cierra sola y los códigos errados se frenan a los 10 por minuto. Medido con `herramientas/prueba-carga.mjs` en la PC de Gustavo: 6 salas llenas usan 6 % de un núcleo y 119 MB; 12 llenas, 10 %. El plan gratis da 10 % de un núcleo que puede ser más lento: por eso 6. Con el plan pago más chico se puede subir.

### Lo que hay que saber del plan gratis
- **El servidor de salas se duerme** a los 15 minutos sin gente y tarda cerca de un minuto en prender. El juego lo despierta al abrirse y lo avisa en pantalla. Carrera rápida y temporada no lo necesitan.
- Render puede reiniciarlo cuando quiera, y aconseja no usarlo para algo en serio. Para una prueba alcanza.
- El centro más cercano que ofrece es Virginia. Probado con 190 ms simulados de ida y vuelta: anda bien.
- Vercel gratis es para proyectos personales, sin fines comerciales, e incluye 100 GB por mes. Una primera carrera baja unos 16 a 19 MB y después se completa hasta 34 MB (con datos del celular, no): alcanza para cerca de 3.000 personas nuevas por mes. Si se pasa, pausa el sitio.
- Antes de compartirlo mucho: las marcas reales (ver «Qué hay que resolver antes de vender»).

## Steam
**Se puede.** Steam no publica una página web: hay que entregar un programa. Electron trae adentro el motor de Chrome, así que el juego se ve igual en todas las PC.

Trámites ([alta](https://partner.steamgames.com/doc/gettingstarted/onboarding), [pago](https://partner.steamgames.com/doc/gettingstarted/appfee)):
1. Firmar el contrato y cargar datos legales, bancarios e impositivos. La cuenta bancaria va al mismo nombre. La verificación impositiva puede tardar hasta 30 días.
2. Pagar USD 100. No se devuelven, pero se recuperan cuando el juego junta USD 1.000 de ingresos.
3. Esperar 21 días desde el pago (en los primeros juegos).
4. Tener la página de «próximamente» publicada al menos 2 semanas.
5. Pasar la revisión: de 1 a 5 días.

Técnica:
- **Electron**, no Tauri. Tauri pesa mucho menos, pero en Linux usa otro motor web y hay [reportes de three.js a 2 cuadros por segundo](https://github.com/tauri-apps/tauri/issues/3988). Eso complica la Steam Deck. A cambio, Electron suma más de 100 MB de descarga.
- Logros y guardado en la nube: con [steamworks.js](https://github.com/ceifa/steamworks.js/), hecho por la comunidad y no por Valve.
- El panel de Steam (Shift+Tab) es lo más delicado: [Valve avisa](https://partner.steamgames.com/doc/features/overlay) que los navegadores no son un buen caso. No es obligatorio, y un juego que dibuja sin parar tiene mejores chances. Hay que probarlo.
- Una compilación para Windows y otra para Linux y Steam Deck.

## Celular
**La PWA es la mejor opción para empezar.** Se instala desde el navegador, se actualiza sola y no paga comisiones.
- **Google Play**: la misma PWA empaquetada (Bubblewrap o PWABuilder). Una cuenta personal nueva necesita [12 personas probando 14 días seguidos](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). El registro cuesta USD 25 una sola vez ([fuente no oficial](https://trystorewatch.com/blog/google-play-developer-account)).
- **App Store**: es la más difícil. Apple [rechaza sitios web reempaquetados](https://developer.apple.com/app-store/review/guidelines/) (regla 4.2). El juego tendría que ir completo adentro de la app. Los USD 99 por año y la necesidad de una Mac son datos que no verifiqué hoy.

## Otras formas de llegar a PC
- **itch.io**: ideal para que lo prueben otros. [Límites](https://itch.io/docs/creators/html5): 1.000 archivos, 500 MB en total y 200 MB por archivo.
- **Microsoft Store**: el registro individual [es gratis](https://www.neowin.net/news/microsoft-store-now-lets-individual-developers-join-for-free/).

## Qué hay que resolver antes de vender
- **Marcas reales**: revisar los nombres de empresas y edificios (por ejemplo, la Torre YPF) y reemplazarlos o pedir permiso.
- **Contenido hecho con IA**: Steam pide declararlo en un formulario. Leer la versión vigente antes de completarlo.
- **Licencias**: mantener los créditos en pantalla (OpenStreetMap, la música CC BY y las letras).
- **Online**: las versiones de tienda pueden usar el mismo servidor de salas: hay que sumarlas a `RYE_ORIGENES`.
- **Guardado**: hoy vive en cada navegador. Steam y web no lo comparten sin cuentas de usuario.

## Orden recomendado
1. Subir la web a un sitio con HTTPS y probar la PWA en un celular y en una PC con Windows.
2. itch.io, para juntar opiniones.
3. Prueba chica de Electron en Windows y Linux, sin Steam, para medir rendimiento y peso.
4. Steam, con más zonas y la temporada terminadas.
5. Google Play. El App Store, solo si vale la pena.
