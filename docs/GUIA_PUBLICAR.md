# Guía para subir el juego a internet

Son dos partes que salen del **mismo repositorio**:

| Qué | Dónde | Para qué |
|---|---|---|
| El juego (lo que se ve y se maneja) | **Vercel** | La página que abre la gente |
| El servidor de salas | **Render** | Crear, buscar y sincronizar las partidas online |

Hacen falta los dos: en el plan gratis de Vercel las conexiones en vivo se cortan a los 5 minutos y una carrera dura más. Sin Render, el juego anda igual pero sin online.

Orden: **GitHub → Render → Vercel → volver a Render**. Render va primero porque Vercel necesita su dirección.

## 1. GitHub
1. Creá un repositorio **privado** y vacío, en tu cuenta personal (no en una organización).
2. En la carpeta del juego:
   ```
   git remote add origin https://github.com/TU-USUARIO/rapido-y-explosiones.git
   git push -u origin main
   ```
   Pesa unos 250 MB: la primera subida tarda.

El correo de tus commits (`git config user.email`) tiene que estar cargado en tu cuenta de GitHub. Si no, Vercel puede no publicar.

## 2. Render (las salas)
1. En [dashboard.render.com](https://dashboard.render.com): **New → Blueprint → Connect** en el repositorio. Lee solo el archivo `render.yaml`: no hay que elegir nada de rendimiento.
2. Si pide `RYE_ORIGENES`, poné `https://*.vercel.app`. Si no lo pide, se carga después en **Environment**.
3. **Deploy Blueprint** y esperá a que termine.
4. Copiá la dirección que te da, del estilo `https://rapido-y-explosiones-salas.onrender.com`.
5. Comprobalo: abrí esa dirección con `/api/salud` al final. Tiene que decir `"ok":true`.

## 3. Vercel (el juego)
1. **Add New → Project** e importá el mismo repositorio.
2. Dejá todo como viene: lo carga `vercel.json`. Si querés controlarlo:

   | Opción | Valor |
   |---|---|
   | Framework Preset | Other |
   | Root Directory | `./` |
   | Install Command | `npm ci` |
   | Build Command | `npm run construir` |
   | Output Directory | `dist` |

3. **Antes de tocar Deploy**, abrí **Environment Variables** y agregá la única que hace falta:

   | Nombre | Valor |
   |---|---|
   | `VITE_SERVIDOR` | la dirección de Render, sin barra al final |

4. **Deploy**. Te da la dirección del juego, por ejemplo `https://rapido-y-explosiones.vercel.app`.

Si te olvidaste la variable o la cambiás después: **Settings → Environment Variables**, y luego **Deployments → ⋯ → Redeploy**. Sin volver a desplegar no toma el cambio.

## 4. Cerrar el servidor a tu página
En Render → el servicio → **Environment**, cambiá `RYE_ORIGENES` por la dirección definitiva del juego. Así ninguna otra página usa tu servidor. Se pueden poner varias separadas por coma.

## 5. Probar que ande
- [ ] El juego abre en la compu y en el celular.
- [ ] Creás una partida **pública** y desde el celular, con datos móviles, aparece en «Buscar partida».
- [ ] Creás una **privada** y se entra con el código en «Me invitaron», y también con el enlace de invitación.
- [ ] Los dos largan, corren y vuelven a la sala.
- [ ] Uno abre el micrófono y el otro lo escucha.

## Voz
Va directo de un jugador a otro: no gasta servidor. **Para escuchar no hace falta micrófono**. Para hablar se toca «Abrir micrófono» en la sala o la **M** corriendo; el navegador pide permiso la primera vez.

- Arranca siempre cerrado. En la sala se puede silenciar a cada uno, y se apaga del todo en Opciones → Sonido.
- Con auriculares Bluetooth, al abrir el micrófono suele bajar la calidad del sonido: es de los auriculares, no del juego.
- Al hablar, los navegadores se conectan entre sí y conocen la dirección de internet del otro. Es lo normal en este tipo de voz, pero conviene saberlo en partidas públicas.

**Si algunos no se escuchan** (pasa en ciertas redes de celular o de empresa), falta un puente. Es optativo, probá primero sin él:
1. En Cloudflare → **Realtime → TURN**, creá una clave. Los primeros 1.000 GB no se cobran; puede pedir una tarjeta.
2. En Render → **Environment** agregá `RYE_TURN_ID` (el identificador) y `RYE_TURN_CLAVE` (el token). No van en Vercel ni en el repositorio.

## Modo libre
En la página publicada está escondido. Para verlo en un navegador, entrá una vez a `https://tu-juego.vercel.app/?libre`; se vuelve a esconder con `?libre=no`. No es una contraseña: quien conozca el enlace también lo ve.

## Rendimiento y límites del plan gratis
- **Se duerme** a los 15 minutos sin gente y tarda cerca de un minuto en prender. El juego lo despierta solo y lo avisa en pantalla.
- **6 partidas a la vez**, de 8 personas cada una, y 2 por conexión a internet. Se cambia en Render con `RYE_MAX_SALAS` y `RYE_SALAS_POR_IP`.
- **Tráfico de Render: 5 GB por mes.** Cada persona corriendo usa unos 23 MB por hora: alcanza para unas 200 horas, sumando a todos.
- **Tráfico de Vercel: 100 GB por mes**, unas 3.000 personas nuevas.
- Si lo vas a mostrar en serio, el plan de Render de **USD 7 por mes** no se duerme. Es la mejora que más se nota.

## Cada vez que cambies algo
`git push` y se publica solo en los dos lados. **No lo hagas con gente corriendo**: si cambia algo de las salas, el servidor se reinicia y corta las carreras.

## Si algo falla
| Qué pasa | Qué mirar |
|---|---|
| «No se pudo conectar con el servidor» | `VITE_SERVIDOR` bien escrita y Vercel vuelto a desplegar |
| Ve las partidas pero no puede entrar | `RYE_ORIGENES` tiene que ser igual a la dirección del juego |
| «Hay una versión nueva del juego» | Recargar la página |
| Tarda un minuto la primera vez | Es normal en el plan gratis: estaba dormido |
| El micrófono no abre | Permiso en el candado, al lado de la dirección |
