# Créditos de recursos

## Interfaz
- **Sofia Sans Condensed / Extra Condensed**: The Sofia Sans Project Authors, SIL OFL 1.1 (`cliente/public/fuentes/`, licencia en `OFL.txt`; archivos de Fontsource).
- **Sansita Swashed**: The Sansita Swashed Project Authors (Omnibus-Type), SIL OFL 1.1 (`cliente/public/fuentes/`, licencia en `OFL-sansita.txt`). Es la letra de los emblemas de lugares.
- **Figuras de los emblemas de lugares** (`cliente/src/interfaz/trazos.ts`): siluetas de Openclipart (dominio público) y una de Openverse (CC0); cada una lleva su número en el archivo.
- **Lámina de los menús e íconos**: dibujo propio (`herramientas/arte.mjs`, `iconos.mjs`); los autos se entintan a partir del Realistic Car Pack de Quaternius, CC0.

## Escenarios
- **KayKit City Builder Bits 1.0** (Kay Lousberg), CC0: utilería, semáforos, faroles y tanques (`herramientas/mundo_utileria.mjs`).
- **Realistic Car Pack** (Quaternius), CC0: autos y taxis estacionados.
- **Universal Base Characters** y **Universal Animation Library** (Quaternius), CC0: público, prensa y camarógrafos de la largada, reducidos y vestidos por código (`herramientas/mundo_gente.mjs`). También los pilotos, sus peinados y sus animaciones (`herramientas/pilotos.mjs`).
- **Lugares emblemáticos** (Puente de la Mujer, Palacio Libertad, estadio, torre, ferry, carritos, Reserva): modelados por código sobre las huellas de OpenStreetMap (`cliente/src/mundo/emblemas.ts`, `cliente/src/mundo/monumentos.ts`); las fotos se miraron solo como referencia, ninguna entra al juego.
- **Comercios (16 frentes e interiores), carteles, contenedores, grúas y pasarelas**: generados por código (`herramientas/mundo_locales.mjs`, `cliente/src/mundo/tramos.ts`); marcas inventadas.
- **Poly Haven**, CC0. Texturas: `asphalt_02`, `concrete_pavers_02`, `cobblestone_square`, `leafy_grass`, `concrete_wall_008`, `red_brick`, `grey_plaster_02`, `herringbone_pavement_02`, `gravelly_sand` (tierra de la Reserva), corteza de `tree_small_02`, hojas de `jacaranda_tree`. De la pista de los lagos: `dense_sand` (arena del Hipódromo), `clean_pebbles` (granza), `granite_tile_03`, `stone_pavers` (lajas), `weathered_brown_planks` (madera). Cielos: `evening_road_01_puresky`, `kloofendal_48d_partly_cloudy_puresky`, `wasteland_clouds_puresky`, `kloppenheim_07_puresky` (`herramientas/mundo_texturas.mjs`).
- **Fachadas y racimos de follaje**: generados por código (`herramientas/mundo_fachadas.mjs`).
- **Mapa**: © colaboradores de OpenStreetMap, licencia ODbL (`herramientas/mundo_mapa.mjs`).

## Sonido
Los motores, las gomas y los avisos se sintetizan (`cliente/src/audio/`). Explosiones, derrumbes, choques, fierros, raspones, vidrio y agua salen de estas grabaciones de freesound.org, recortadas y ecualizadas con `herramientas/sonidos.py`. Todas son **CC0** (licencia vista en la página de cada una). Las de craigsmith son de la biblioteca de efectos de cine de la USC.
- **Huge Explosion** (259300), de unfa: explosión. freesound.org/s/259300
- **Explosion and Rubble/Debris** (132929), de usuario borrado 1887925: explosión. freesound.org/s/132929
- **Explosion_01** (235968), de tommccann: explosión. freesound.org/s/235968
- **Dynamite explosion in the mountain** (251401), de felix.blume: explosión: dinamita real, grabada en la montaña. freesound.org/s/251401
- **Huge Cinematic Explosion** (486551), de musicace17: súper. freesound.org/s/486551
- **Huge Explosion Part 2 - Impact** (366088), de bevibeldesign: súper. freesound.org/s/366088
- **G33-22-Falling Debris and Explosion** (438528), de craigsmith: derrumbe. freesound.org/s/438528
- **S10-19 Falling wooden beam; big interior crash; house collapses** (675967), de craigsmith: derrumbe. freesound.org/s/675967
- **building collapse / demolition** (712918), de greyfeather: derrumbe. freesound.org/s/712918
- **S35-11 Volcano explosion with debris** (675740), de craigsmith: impacto de la súper contra el piso. freesound.org/s/675740
- **Cinematic Trailer Hit Explosion CC0** (513110), de Wakerone: arranque de la súper. freesound.org/s/513110
- **boom 1 bassest** (239954), de Logicogonist: golpe grave al activar una trampa. freesound.org/s/239954
- **S30-03 Two cars crash with screams** (675261), de craigsmith: choque contra la pared (solo el golpe). freesound.org/s/675261
- **Car Crash_EXT** (346299), de PauliusI: choque contra la pared y choque fuerte. freesound.org/s/346299
- **S37-03 Car hits two phone booths; metal & glass** (675911), de craigsmith: choque fuerte. freesound.org/s/675911
- **Crash** (420356), de CogFireStudios: choque contra la pared, choque fuerte y fierros. freesound.org/s/420356
- **G26-16-Truck Crash into Car** (438335), de craigsmith: choque contra la pared, choque medio, toque y fierros. freesound.org/s/438335
- **car crash short 1** (807438), de Logicogonist: choque contra la pared, choque medio y toque. freesound.org/s/807438
- **Car Crash (with Glass)** (592388), de magnuswaker: choque contra la pared, choque medio, toque, fierros y vidrio. freesound.org/s/592388
- **Car accident. Real. Interior.** (449062), de softwalls: accidente real grabado desde adentro del auto: el golpe grave de todos los choques. freesound.org/s/449062
- **G26-06-Cement Crashes** (438323), de craigsmith: hormigón de los choques contra la pared, cosas pesadas que caen al piso. freesound.org/s/438323
- **S37-27 Various side swipes and metallic crashes** (675850), de craigsmith: raspones. freesound.org/s/675850
- **Window break** (648134), de 5plus5equalspatata: vidrio. freesound.org/s/648134
- **Water explosion 1** (212689), de TB0Y298: agua. freesound.org/s/212689
- **Big Water Splash** (442773), de qubodup: agua. freesound.org/s/442773
- **Big falling debris (crash)** (703247) y **Fall debris (crash)** (703248), de xkeril: restos de chapa que caen. freesound.org/s/703247 · freesound.org/s/703248
- **Debris Falling on Tank 1** (530209), de Richard27: restos de chapa. freesound.org/s/530209
- **S41-13 Small glass breaks** (675854), de craigsmith: restos de vidrio. freesound.org/s/675854
- **rock slide** (655368), de 21100495: restos de piedra. freesound.org/s/655368
- **Crate Break 4** (66780), de kevinkace, y **crate_break4** (856631), de K-Forces: restos de madera. freesound.org/s/66780 · freesound.org/s/856631
- **Running Through Grass And Leaves In The Woods** (321671), de darranambler: plantas que se rompen y piso de pasto. freesound.org/s/321671
- **Tires on Gravel Road 2** (251662), de OBXJohn: piso de tierra. freesound.org/s/251662
- **car drives over cobblestones** (528562), de Garuda1982: piso de adoquín, baldosa y madera. freesound.org/s/528562

## Música
- **Hyper Ultra-Racing** (cynicmusic), CC0: opengameart.org/content/hyper-ultra-racing. En el juego, «Adrenalina».
- **Perpetual Tension** (Zander Noriega), **CC BY 3.0** (hay que nombrar al autor; está en la pantalla de créditos): opengameart.org/content/perpetual-tension. Se le ajustó el volumen. En el juego, «Suspenso».
- **Drum and bass** (bertsz), CC0: opengameart.org/content/drum-and-bass. En el juego, «Pulso».
- **Epic Boss Battle** (Juhani Junkala / SubspaceAudio), CC0: opengameart.org/content/boss-battle-music. En el juego, «Épica».
