---
type: handoff
title: Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente
description: Punto único de verdad para continuar el trabajo entre sesiones y entre distintos agentes (Gemini/Antigravity, Claude Code, Codex, etc.) sin perder contexto ni duplicar trabajo.
tags: [handoff, multi-agent, roadmap, status, context]
timestamp: 2027-01-01T22:45:00+01:00
---

# Stick Rōnin 3D — Estado Vivo y Relevo Multi-Agente

> **Si eres un agente nuevo o acabas de renovar sesión, LEE ESTE ARCHIVO PRIMERO.**
> Fuente visual interactiva para Daniel: `roadmap.html` (alimentada por `roadmap-data.js`).

---

## Ahora mismo · Los 10 errores de Sentry (en `main`, v1.15, 1 ene 2027, Claude Code)
- **Daniel:** «investiga en sentry todo lo mal que hay, y arréglalo». Ficha: [errores-sentry](../ftd/errores-sentry.md).
- **Construido:** cada archivo lleva la huella de su contenido y el juego no arranca si no casan: en githack salta a la última versión completa; en la web oficial vuelve a pedirlos. En la Mesa AR, salir y escanear se piden fuera del fotograma (antes, al escanear, se quedaba congelada) y un mando que no vibra no da error. Sin gráficos 3D sale un aviso. Sentry recibe la versión del juego.
- **No tocado:** armas, daño, enemigos, mandos ni botones.
- **Publicado:** v1.15 (`88762f6`), comprobada en la web oficial en móvil, PC y editor. Los 10 errores están marcados como resueltos en Sentry; no queda ninguno abierto.
- **Probado:** 757 unitarias y las 56 de navegador (6 fallaron en la primera pasada, con el equipo cargado; 5 pasaron al repetirlas y en `verify-xr` se corrigió la propia prueba, que dependía de la suerte).
- **En githack** (`a7c55d4`): arranca sin errores y el salto con archivos mezclados funciona. La primera vez al día sale un aviso suyo, «One more step»: se toca «Open the page».
- **Sin probar:** las gafas de verdad, un móvil, y la revisión por otro agente.
- **Aviso:** los `?v=` ya no se suben a mano. Tras tocar `models/*.js`, `anim-sync.js` o un modelo, `npm run sellar`; `npm run build:engine` lo pasa solo. Lo vigila `tests/unit/sello.test.js`.
- **Siguiente paso exacto:** que Daniel, con las gafas y la web oficial, pause en la Mesa AR y pulse «Volver a escanear la habitación».

## Antes · Saltar sin frenar, pared agachado, sombra entera y tinta de noche (en `main`, v1.14, 31 dic 2026, Claude Code)
- **Daniel:** «no genera sombras», «el estilo del sombreado no se nota», «cada vez que tiene que saltar algo se para medio segundo», «cuando corra por la pared esté un poco agachado». Ficha: [salto-fluido-y-sombra](../ftd/salto-fluido-y-sombra.md).
- **Construido:** el rōnin ve venir el obstáculo y lo pasa a la velocidad que llevaba (`VLF`); por la pared va agachado; su cuerpo hace sombra; de noche se ven manchas, trazo y papel (`INK_NIGHT`).
- **No tocado:** botones, daño, enemigos, `ledgeClimb` ni la Mesa AR.
- **Sin probar:** Android.
- **Aviso:** quien toque el salto o la carrera pasa `verify-vault`, `verify-paredes` y `verify-ronin`.
- **Publicado:** `main` en v1.14 (`f9da475`), comprobado en la web oficial. Decisión de Daniel: la web oficial va igual que `dev`, salvo los números de daño, que salen apagados.
- **Enlace de pruebas atascado:** `raw.githack.com/.../dev/index.html` sirvió la versión vieja más de 6 horas. Corrección del 1 ene 2027: githack no hace caso al `?v=`. Para la última al momento, `…/stick-ronin/<confirmación completa>/index.html`, que conserva el progreso.
- **Siguiente paso exacto:** que Daniel diga cómo ve en su móvil la sombra, la tinta y el salto.

## Antes · Sombrero de paja, hombros nuevos y tinta de verdad (31 dic 2026, Claude Code)
- **Daniel:** «ponle un gorro típico japonés de paja», «más grande, estilo Ghost of Tsushima», «un shader que se sienta mucho más tinta y no tanto cel shading», «súbelo a main». Ficha: [sombrero-hombros-y-tinta](../ftd/sombrero-hombros-y-tinta.md).
- **Construido:** sombrero (`src/engine/kasa.js`, `SRKASA`) que cede ante los brazos, choca con la bufanda y se quita en Ajustes; hombros con músculo; sombras con borde mojado, línea de pincel que no pinta sobre las manos.
- **No tocado:** daño, ritmo, mandos ni dificultad.
- **Sin probar:** Android y gafas de verdad.
- **Publicado:** `main` en v1.13 (`b475458`), comprobado en la web oficial. Incluye también Katana Ryūsui, Tekkō Kudaki, la bufanda que choca y la imagen de compartir.
- **Visto y sin arreglar:** al cargar la katana, el puño izquierdo no agarra la funda (a unos 9 cm).
- **Aviso:** si cambia la malla del rōnin, hay que pasar `tests/unit/kasa.test.js` y `tests/e2e/verify-sombrero.mjs`.
- **Siguiente paso exacto:** que Daniel lo vea en su móvil y diga si prefiere jugar con sombrero o sin él.

## Antes · El enlace del juego lleva imagen e icono (en `dev`, 31 dic 2026, Claude Code)
- **Daniel:** «intentar mejorar las interacciones con la web». Ficha: [enlace-que-invita](../ftd/enlace-que-invita.md).
- **Construido:** descripción, tarjeta al compartir (`assets/web/compartir.jpg`) e iconos en la cabecera de `index.html`.
- **No tocado:** el juego, los menús y `main`.
- **Sin probar:** la tarjeta en WhatsApp o Instagram, que solo leen la web oficial.
- **Siguiente paso exacto:** que Daniel dé permiso para pasar esto y la bufanda a `main`.

## Antes · La bufanda ya no atraviesa al rōnin (en `dev`, 31 dic 2026, Claude Code)
- **Daniel:** «la bufanda atraviesa a nuestro muñeco y se ve fatal, arregla eso antes de hacer otro vídeo». Ficha: [bufanda-sin-atravesar](../ftd/bufanda-sin-atravesar.md).
- **Construido:** la cinta choca con el cuerpo de verdad y nace de un pañuelo al cuello. Antes, entre el 9 % y el 24 % de la tela estaba dentro del cuerpo; ahora, entre el 0 % y el 0,2 %. Motor nuevo `src/engine/scarf.js` (`SRSCARF`).
- **No tocado:** la bufanda del muñeco de palos, los adornos de las transformaciones, daño, ritmo y `main`.
- **Sin probar:** Android y gafas de verdad, y la revisión por otro agente.
- **Aviso:** si cambia la malla del rōnin, hay que repasar las medidas de `scarf.js`. Lo vigila `tests/e2e/verify-bufanda.mjs`.
- **Siguiente paso exacto:** que Daniel la vea en su móvil, en `dev`, y diga si pasa a `main`.

## Antes · El cargado del Kudaki es un puño de piedra (en `dev`, 30 dic 2026, Claude Code)
- **Daniel:** «Cámbiame también el cargado. Haz algo más espectacular, por favor». Ficha: [tekko-kudaki](../ftd/tekko-kudaki.md).
- **Construido:** al mantener, las rocas del suelo forman un puño enorme en tu mano. Al soltar sale volando, se lleva a los que pilla y revienta. Modelo y vuelo en `src/engine/armas.js` (`SHOT.puno`, `fistAt`), efectos `gather`, `fly` y `shatter`, y dos animaciones cambiadas (`cg` y `mc`). Se ve igual en el editor y lo ve el compañero en una sala. El daño es parecido al de antes.
- **No tocado:** el Tekkō de siempre, el arrastre, los botones, la dificultad y `main`.
- **Sin probar:** Android y gafas de verdad, dos móviles en una sala, y la revisión por otro agente.
- **Aviso:** el puño es un proyectil (`PROJ`, `k:'puno'`). Quien ponga `life` a 0 a un proyectil lo hace reventar en su siguiente paso. Los clips de serie que cambian de nombre van en `B_REN`.
- **Siguiente paso exacto:** que Daniel pruebe el Tekkō Kudaki en el dojo (Elegir arma, la última) y diga si el puño llega lo bastante lejos y si la carrera del arrastre se queda corta o larga. Después, si quiere, el nitō con el combo de dos espadas que se le propuso.

## Antes · El especial del Kudaki es un arrastre (en `dev`, 30 dic 2026, Claude Code)
- **Daniel:** «Modifica el agarre y haz algo mas interesante porfavor». Ficha: [tekko-kudaki](../ftd/tekko-kudaki.md).
- **Construido:** estampa a un zombi, corre con él llevándose a los que cruza, salta girando y cae de cabeza sobre todos. Se guía con el joystick y el especial otra vez adelanta el salto. Dos animaciones editables (`gr` y `gs`), un surco de tinta en el suelo (`scrape`) y el martillo «Segundo temblor».
- **No tocado:** el agarre del Tekkō de siempre, los botones, la dificultad y `main`.
- **Sin probar:** Android y gafas de verdad, dos móviles en una sala, y la revisión por otro agente. No se ha medido el daño por segundo del especial.
- **Aviso:** un enemigo que lleve el jugador se marca con `heldT` cada paso (`kudHold`); así su física no lo mueve.
- **Siguiente paso exacto:** que Daniel pruebe el arrastre en el dojo y diga si la carrera se queda corta o larga. Después, si quiere, el nitō con el combo de dos espadas que se le propuso.

## Antes · Tekkō Kudaki, puños que rompen (en `dev`, 30 dic 2026, Claude Code)
- **Daniel:** «Para el fighter busca en el juego lost ark las fighters y basate en algo como eso […] inclusive de vfx» y «Intentalo con el tekko». Ficha: [tekko-kudaki](../ftd/tekko-kudaki.md).
- **Construido:** arma número 14, libre desde el principio. Toque: 5 golpes que van a más y acaban rompiendo el suelo. Mantener: el suelo se rompe en línea. En el aire: caída con el puño por delante. Especial: agarre con el puño cargado y estallido al lanzar (cambiado después, ver arriba). Nueve animaciones que se editan en el editor. Efectos nuevos de tinta: roca que salta y suelo agrietado.
- **No tocado:** el Tekkō de siempre, las otras 12 armas, los botones, la dificultad y `main`.
- **Sin probar:** Android y gafas de verdad, dos móviles en una sala, y la revisión por otro agente. En una sala, el brillo del puño al cargar el agarre solo lo ve quien juega.
- **Aviso:** no tiene estilo Ryū, como la Ryūsui. Lo que valga para los dos puños pregunta a `FIST`, no a `tekko`.
- **Siguiente paso exacto:** que Daniel pruebe el Tekkō Kudaki en el dojo (Elegir arma, la última) y diga qué golpe cambiaría. Después, si quiere, el nitō con el combo de dos espadas que se le propuso.

## Antes · Katana Ryūsui, los golpes de un vídeo en una copia de la katana (en `dev`, 29 dic 2026, Claude Code)
- **Daniel:** «investiga este video de Instagram y intenta coger estas animaciones y integralas como combo a la katana […] añade la katana otra vez como si fuera otra arma». Ficha: [katana-ryusui](../ftd/katana-ryusui.md).
- **Construido:** arma número 13, libre desde el principio. Toque: 7 tajos. Mantener y soltar: combo aéreo de 4 cortes. En el aire: picado. Las 12 animaciones se editan en el editor, que gana «Vuelve a dar» en Golpes. Daño por segundo igualado al de la katana.
- **No tocado:** la katana de siempre, las otras 11 armas, los botones, la dificultad y `main`.
- **Sin probar:** Android y gafas de verdad, y verla en la mano de un amigo en una sala.
- **Aviso:** no tiene estilo Ryū. Lo que lea `RYU[tipo]` debe admitir que no exista.
- **Siguiente paso exacto:** que Daniel pruebe la Katana Ryūsui en el dojo (Elegir arma, la última) y diga si el combo se parece al vídeo y qué golpe cambiaría. Siguen pendientes los apartados de abajo.

## Antes · v1.12 publicada en `main`: ojos rojos de serie (29 dic 2026, Claude Code)
- **Daniel:** «sí, enciende también los ojos rojos y publícalo». Ficha: [publicar-v1-12](../ftd/publicar-v1-12.md).
- **Construido:** en la web oficial los enemigos llevan los ojos rojos. A quien tenía ajustes guardados se le encienden una vez (`defV` 2), también a quien ya pasó por la v1.11; si los apaga, se respeta.
- **Coste:** 0,3 ms por imagen como mucho, en móvil simulado con 60 enemigos.
- **No tocado:** daño, ritmo, dificultad y botones. Siguen apagados de serie los números de daño.
- **Sin probar:** Android, gafas y dos móviles de verdad.
- **Siguiente paso exacto:** que Daniel abra la web oficial en su Android y diga si va fluida y si ve bien a los enemigos de noche.

## Antes · v1.11 publicada en `main`: 3D y niebla de serie (29 dic 2026, Claude Code)
- **Daniel:** «enciende el protagonista 3D y la niebla en la web oficial y también todo el tema del online». Ficha: [publicar-v1-11](../ftd/publicar-v1-11.md).
- **Construido:** en la web oficial vienen encendidos el protagonista 3D y la noche de niebla. A quien tenía ajustes guardados se le encienden una vez (`defV`); si los apaga, se respeta.
- **El online** ya había entrado entero en la v1.10, con «Jugar cerca».
- **No tocado:** daño, ritmo, dificultad y botones. Siguen apagados de serie los números de daño y los ojos rojos.
- **Sin probar:** fluidez en un Android de verdad, gafas y dos móviles.
- **Siguiente paso exacto:** que Daniel abra la web oficial en su Android y diga si va fluida y si ve bien a los enemigos de noche.

## Antes · v1.10 publicada en `main` (29 dic 2026, Claude Code)
- **Daniel:** «sube a main todo lo que falta por subir». Ficha: [publicar-v1-10](../ftd/publicar-v1-10.md).
- **Construido:** `main` pasa de la v1.9 a la v1.10 con todo lo de `dev` desde el 23 dic. Prueba nueva `tests/e2e/verify-publicar.mjs`: el juego como lo ve un jugador en la web oficial.
- **Arreglado de paso:** los zombis de las islas que se caían solos al bajar un escalón junto al borde.
- **No tocado:** daño, ritmo, dificultad ni botones. En la web oficial siguen apagados de serie el protagonista 3D, los números de daño, la noche de niebla y los ojos rojos.
- **Sin probar:** móvil y gafas de verdad, y dos móviles con esta versión.
- **Siguiente paso exacto:** que Daniel abra la web oficial en su Android y diga si algo va mal. Siguen pendientes los apartados de abajo, que ya están en `main`.

## Antes · Islas de los cerezos: molinos, huertos que se rompen y atardecer (en `dev`, 29 dic 2026, Claude Code)
- **Daniel:** «hay molinos de agua que no dan al agua», «los cultivos son demasiado básicos», «que al pisarlos o golpearlos salgan hojas; destruirlos todos te da un cofre de oro», «haz que la luz de las islas esté en un atardecer». Ficha: [mapa-islas-cerezos](../ftd/mapa-islas-cerezos.md).
- **Construido:** dos molinos con la rueda dentro del arroyo y bajo la cascada. Ocho bancales con 135 plantas que se rompen con hojas, trozos y sonido; todas rotas dan un cofre de oro, una vez por partida. Luz de atardecer en todo el mapa.
- **No tocado:** daño, ritmo, dificultad, botones, los otros cuatro mapas y `main`.
- **Sin probar:** móvil y gafas de verdad, y los huertos en un Asedio entre dos móviles.
- **Siguiente paso exacto:** que Daniel vaya a la isla de los huertos (dojo → «Ir a las islas») y diga si le gustan la luz y cómo se rompen. Siguen pendientes los apartados de abajo.

## Antes · «Jugar cerca» en las salas (en `dev`, 29 dic 2026, Claude Code)
- **Daniel:** «Sí, añade el botón Jugar cerca y súbelo a dev». Ficha: [salas-online](../ftd/salas-online.md), T13.
- **Construido:** botón en la sala que conecta los móviles directos si están en la misma wifi. Pide el permiso de micrófono a quien lo toca, no graba nada y lo suelta al conectar. Si se separan, siguen por internet. Explicado en la ayuda del multijugador.
- **No tocado:** botones de combate, daño, ritmo, partida en solitario y `main`.
- **Sin probar:** dos móviles de verdad con zona wifi. La prueba usa dos pestañas del mismo PC.
- **Siguiente paso exacto:** que Daniel comparta su wifi con su amigo, toque «Jugar cerca» y diga cuántos milisegundos salen. Siguen pendientes los apartados de abajo.

## Antes · Asedio entre amigos con mala red (en `dev`, 28 dic 2026, Claude Code)
- **Daniel, como invitado con datos móviles:** «los enemigos volaban constantemente y nunca les hacia daño directamente», «no veia las transformaciones de mi compañero». Ficha: [salas-online](../ftd/salas-online.md), T11 y T12.
- **Construido:** los enemigos del invitado van entre dos fotos del anfitrión, a su hora, y ya no vuelan. Lo que golpea el invitado reacciona al instante en su móvil y no se deshace. Se ven las transformaciones, la fusión y el arma mejorada del compañero.
- **No tocado:** daño, ritmo, botones, partida en solitario y `main`.
- **Sin probar:** dos móviles de verdad con este arreglo.
- **Aviso:** las pruebas de salas de antes no tenían retraso y salían verdes. Todo cambio del Asedio entre amigos pasa por `verify-red-mala.mjs`.
- **Siguiente paso exacto:** que Daniel y su amigo abran la misma versión y repitan el Asedio con Daniel de invitado. Siguen pendientes los apartados de abajo.

## Antes · Se ve lo que hace el compañero (en `dev`, 28 dic 2026, Claude Code)
- **Daniel, jugando con un amigo:** «yo no veo sus vfx ni sus ataques ni a los bichos que mata es muy inconsistente visualmente». Ficha: [salas-online](../ftd/salas-online.md), T9 y T10.
- **Construido:** en cada móvil se ven los ataques, estelas, disparos, poderes y sonidos del otro, con su rareza y su bendición. Lo que mata cae a la vista. El compañero sale con el modelo del rōnin y se mueve sin saltos. El relevo repite lo que se pierde y tiene otra reserva.
- **No tocado:** daño, ritmo, botones, partida en solitario y `main`.
- **Sin probar:** dos móviles de verdad.
- **Aviso:** un efecto propio hecho con las recetas de `INKV` que envuelve `MFXC` se ve solo; una lista nueva de cosas que duran se apunta en `mfxStep`. Pasa `verify-companero.mjs`.
- **Siguiente paso exacto:** que Daniel y su amigo abran la misma versión y digan si ya se ve todo y si va más suave. Siguen pendientes los apartados de abajo.

## Antes · Salas online y Asedio entre amigos (en `dev`, 28 dic 2026, Claude Code)
- **Daniel:** arreglar el online, Asedio con dificultad y de 1 a 4 jugadores, 1 contra 1 y todos contra todos eligiendo mapa, y que funcione con datos móviles. Ficha: [salas-online](../ftd/salas-online.md).
- **Construido:** dos caminos de conexión (directo y relevo cifrado) que se eligen solos y vuelven tras un corte. Sala con modo, mapa y milisegundos de cada uno. 1 contra 1 a 5 bajas y todos contra todos a 10, en los cinco mapas. Asedio con mapa, 4 dificultades y 1-4 jugadores, solo o con amigos: manda el anfitrión, los huecos los llenan aliados 🤖 y cada uno tiene su botín, sus cartas y su forja. Cada jugador tiene su propio camino para los enemigos (5,2 → 0,6 ms por paso). Arreglado el fallo que dejaba de dibujar en las partidas entre jugadores.
- **No construido:** arañas, Ōmukade y montar a Karura en el Asedio entre amigos; entrar en una partida empezada.
- **No tocado:** partida normal, botones de combate y `main`.
- **Sin probar:** dos móviles de verdad, con datos o con zona wifi.
- **Aviso:** las reglas de la sala están en `src/engine/sala.js` y la conexión en `src/engine/net-link.js`. Pasa `verify-salas.mjs`, `verify-asedio.mjs`, `verify-asedio-amigos.mjs` y `verify-asedio-partida.mjs`. Un campo nuevo de enemigo que cambie en combate va en `DYN`; un peligro del mapa que mate enemigos no actúa en el invitado (`SIEGE.cl`).
- **Siguiente paso exacto:** que Daniel lo pruebe con otro móvil (T8 de la ficha). Siguen pendientes los apartados de abajo.

## Antes · Todos los sonidos rehechos otra vez, menos los cortes de espada (en `dev`, 28 dic 2026, Claude Code)
- **Daniel:** «los SFX son malísimos», «solo los tajos, lo demás cámbialo». Ficha: [sonidos-y-vfx](../ftd/sonidos-y-vfx.md), tercera vuelta.
- **Construido:** 157 sonidos con grabaciones de verdad casi sin tocar, elegidas escuchando unas 700 pruebas con dos modelos de IA instalados en el PC. Mismos nombres, tomas y volumen.
- **No tocado:** los cortes de espada, los efectos visuales (Daniel los da por buenos), daño, ritmo, botones y `main`.
- **Sin probar:** Android, iPhone, gafas. Ninguna persona los ha oído.
- **Aviso:** la receta es `tools/audio/receta.txt`. Un sonido nuevo se busca con `buscar.py` y se comprueba con `oido.py`; sin filtros fuertes ni bajadas grandes de tono.
- **Después (28 dic, tarde), a petición de Daniel:** salto nuevo, pisadas a la mitad de volumen y más variadas, y pasos de agua (`paso_arroyo`) en los arroyos de las islas de los cerezos.
- **Siguiente paso exacto:** que Daniel oiga las voces (dojo → botón de cada monstruo) y juegue una partida, y diga cuáles no le gustan. Siguen pendientes los apartados de abajo.

## Antes · Voces de los bichos, pisadas y efectos rehechos (en `dev`, 28 dic 2026, Claude Code)
- **Daniel:** «generar sonidos de los bichos que aparecen, las pisadas sobre madera de los tejados o sobre los adoquines» y «los VFX son malísimos». Fichas: [sonidos-y-vfx](../ftd/sonidos-y-vfx.md) y [vfx-tinta](../ftd/vfx-tinta.md).
- **Construido:** 157 sonidos nuevos. Cada bicho tiene voz al aparecer, atacar y morir; las pisadas cambian con el suelo (adoquín, madera, tierra, agua) y los onis pisan fuerte. Golpes, avisos, premios y menús también son nuevos; solo quedan los cortes de espada. Tajo nuevo: pincelada negra con filo blanco. Fogonazo al acertar y mucha menos sangre.
- **No tocado:** daño, alcance, ritmo, animaciones, botones y `main`.
- **Sin probar:** Android, iPhone, gafas y fps. El agente mide los sonidos, pero no los oye.
- **Aviso:** un enemigo nuevo necesita su fila en `VOZ` (`src/engine/sfx.js`). Las filas de la hoja de dibujos salen de `SRINK.ROWS`. Pasa `verify-voces.mjs`.
- **Siguiente paso exacto:** que Daniel juegue en `dev` (en el dojo, cada botón de monstruo deja oír su voz) y diga qué voces o sonidos no le gustan y si los efectos van por buen camino. Siguen pendientes los apartados de abajo.

## Antes · Sombras más ligeras y niebla de día en las islas (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** «prueba las sombras una imagen sí y otra no y añade la fog al nuevo mapa de sakura». Fichas: [sombras-alternas](../ftd/sombras-alternas.md) y [noche-de-niebla](../ftd/noche-de-niebla.md).
- **Construido:** las sombras del sol se rehacen la mitad de veces y se ven igual; ahorra entre 0,7 y 2,3 ms por imagen en un móvil simulado. Las Islas de los cerezos tienen niebla clara: sigue siendo de día, se apoya en cada isla y rebosa por los bordes. También en la Mesa AR.
- **No tocado:** daño, vida, ritmo, animaciones, botones, los modelos del mapa y `main`.
- **Sin probar:** Android, iPhone y gafas de verdad.
- **Aviso:** `renderer.shadowMap.autoUpdate` está apagado. `mistOn()` dice si hay niebla y `nightOn()` si está oscuro: en las islas no son lo mismo. Pasa `verify-sombras.mjs` y `PART=islas verify-niebla.mjs`.
- **Siguiente paso exacto:** que Daniel vea las islas con niebla (dojo → «Ir a las islas»), diga si la quiere más suave o más densa, y juegue en su Android por si nota algo en las sombras. Siguen pendientes los apartados de abajo.

## Antes · Islas de los cerezos, mapa nuevo (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** «rehacer el mapa sakura basándote en este concept», con «vacío de verdad», y «haz los árboles más orgánicos». Ficha: [mapa-islas-cerezos](../ftd/mapa-islas-cerezos.md).
- **Construido:** cuatro islas sobre las nubes (aldea, pagoda, huertos y árbol casa con dos balcones), cinco puentes y un barco. Caer quita un 10 % de vida y te devuelve al borde; los enemigos que caen mueren. Árboles con tronco de hebras y copa de ramilletes. Textos, dojo, Info y Mesa AR al día.
- **No tocado:** dificultad del mapa, desbloqueo, armas, enemigos, botones, los otros cuatro mapas y `main`.
- **Retirado:** el bosque de sakura y, con él, el editor de mapas en Blender (`?mapa=`). El addon y `mapas/bosque.json` siguen en el repositorio.
- **Sin probar:** Android, iPhone y gafas de verdad.
- **Aviso:** el suelo de las islas está a 10 m. Para alturas usa `footH()`, no `P.y`; para poner algo en el mapa, `cerSpot`. Pasa `verify-cerezos.mjs`.
- **Siguiente paso exacto:** que Daniel lo juegue (dojo → «Ir a las islas») y diga qué retocar y si caer se siente justo. Siguen pendientes los apartados de abajo.

## Antes · Sonidos más agradables: mezcla hecha, falta elegir estilo (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** regenerar los sonidos y los efectos para que gusten más, con skills y herramientas. Aprobó el plan. Ficha: [sonidos-y-vfx](../ftd/sonidos-y-vfx.md).
- **Construido:** en las hordas suenan como mucho 16 voces en móvil y 24 en PC, y el peligro se oye siempre. Los avisos de enemigos, los premios, los menús y los compañeros ya no comparten sonido con tu carga (89 usos repartidos). El cofre pasa por la misma mezcla.
- **No tocado:** las grabaciones (aún son las de antes), los efectos visuales (ya estaban rehechos en tinta), daño, ritmo, botones y `main`.
- **Sin probar:** Android, iPhone y gafas. El agente mide, pero no oye.
- **Aviso:** un sonido nuevo necesita su fila en `SFX_MANIFEST` y en `SFX_MIX` (`src/engine/sfx.js`). Pasa `tests/unit/sfx.test.js`.
- **Siguiente paso exacto:** que Daniel escuche la prueba de 6 sonidos en 3 estilos y elija. Después, rehacer todos en ese estilo (T4 de la ficha; herramientas en `tools/audio/`). Sigue pendiente lo del apartado de abajo.

## Antes · El rōnin tiene peso al moverse, fase 1 (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** traer la forma de moverse de su proyecto de zombis, adaptada al estilo de aquí. Aprobó el diseño: [ronin-peso-y-transiciones](../sdd/specs/ronin-peso-y-transiciones.md).
- **Construido:** el giro coge y suelta velocidad; cabeza y pecho se adelantan y el cuerpo se tumba hacia dentro. Giro de 90°: 0,27 s (antes 0,35). De 30°: 0,28 s (antes 0,15). Los pies patinan menos en curva. `?peso=0` deja el giro de antes para comparar.
- **No tocado:** velocidad, arranque, frenada, dash, salto, ataques, daño, botones y `main`. Disparando el arco, el giro es el de siempre.
- **Sin probar:** Android y Mesa AR (en este PC falta `iwer` para `verify-xr.mjs`).
- **Aviso:** los números están en `CFG` de `src/engine/ronin-motor.js`. Si se tocan, pasa `verify-peso.mjs` y `verify-arco.mjs`.
- **Siguiente paso exacto:** que Daniel compare en su Android con y sin `?peso=0` y diga si las correcciones pequeñas le molestan al esquivar. Si molestan, dejar el muelle solo en el cuerpo. Después, fases 2 y 3: arranque y media vuelta con animación propia. Sigue pendiente lo del apartado de abajo.

## Antes · Efectos y noche de niebla en las gafas (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** «en VR no se ven los VFX nuevos ni la fog» y «aligéralos para VR». Fichas: [vfx-tinta](../ftd/vfx-tinta.md), [noche-de-niebla](../ftd/noche-de-niebla.md) y [mesa-ar-quest](../ftd/mesa-ar-quest.md).
- **Construido:** los efectos salían 45 veces más grandes y se recortaban enteros; ya se ven, algo más grandes que en la pantalla. Noche, niebla y ojos rojos dentro de la mesa, en los cinco mapas y con los mismos ajustes. Las armas del suelo van en 2 llamadas de dibujo (también en el móvil) y las partículas solo mandan lo que se ve.
- **No tocado:** daño, vida, ritmo, animaciones, botones, la imagen de la pantalla y `main`.
- **Sin probar:** gafas de verdad (el MCP de Meta no las encontró) y Android. Todo está mirado y medido en unas Quest 3 simuladas.
- **Aviso:** un dibujo nuevo que use `camera.matrixWorld` tiene que quitarle la escala. Pasa `verify-xr-efectos.mjs`.
- **Siguiente paso exacto:** que Daniel lo pruebe en las Quest con `?ardebug=1` y diga los fps, si la noche se ve oscura con su habitación y si los efectos tapan. Con las gafas por USB, medirlo con el MCP de Meta.

## Antes · Lógica más ligera y niebla que se queda abajo (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** «aligera la lógica y deja la niebla abajo». Fichas: [logica-mas-ligera](../ftd/logica-mas-ligera.md) y [noche-de-niebla](../ftd/noche-de-niebla.md).
- **Construido:** cada paso de la lógica cuesta un 45 % menos en la ciudad, un 33-40 % en el bosque y entre un 11 y un 47 % en los demás. La partida sale idéntica (60 de 60 comparadas). La niebla se apoya en la calle o la terraza y no sube a los tejados ni a las copas.
- **No tocado:** daño, vida, ritmo, movimiento, animaciones, botones, sombras y `main`.
- **Sin probar:** Android, iPhone y gafas de verdad.
- **Aviso:** un campo nuevo de zombi se apunta en `Z0` (`index.html`); si no, vuelve a ir lento. Pasa `zombi-campos.test.js`.
- **Siguiente paso exacto:** Que Daniel juegue en su Android a la oleada 6 y a la 15 y diga si va más fluido, y si le gusta que la niebla se quede abajo. Después, lo que más pesa es dibujar: sombras una imagen sí y otra no. Sigue pendiente lo del apartado de abajo.

## Antes · Noche de niebla: otra ambientación, para probar (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** niebla con volumen, efectos que brillan y ojos rojos en todos los zombis y bichos, «para probar otra ambientación y otro estilo». Ficha: [noche-de-niebla](../ftd/noche-de-niebla.md).
- **Construido:** los cinco mapas de noche con niebla que se mueve, golpes, faroles y lava que alumbran, y ojos rojos en todos los enemigos. Ajustes → Gráficos: interruptores «Noche de niebla» y «Ojos rojos» y dos deslizadores. Las dos cosas, encendidas en `dev` y apagadas en la web oficial. Al apagarla, el papel de siempre, igual que antes.
- **No tocado:** daño, vida, ritmo, animaciones, botones, el editor y `main` (la Mesa AR entró después, arriba).
- **Sin probar:** Android, un iPhone y gafas de verdad.
- **Rendimiento (móvil medio simulado, sin probar en uno real):** la noche cuesta unos 3-8 ms por imagen en calidad 1 y 0-3 en calidad 0. Lo que más frenaba era la lógica del juego (8-13 ms por paso); ya está aligerada. Las sombras, unos 3 ms. Números en la ficha.
- **Aviso:** está en `src/engine/mist.js` (`SRMIST`). Un modelo nuevo necesita su fila en `EYES`; un bicho dibujado con piezas, la suya en `EYP` (`index.html`). Pasa `verify-niebla.mjs`.
- **Siguiente paso exacto:** Que Daniel pruebe la noche de niebla en el móvil y diga si la quiere fija, solo para algunos mapas o fuera, y si va fluida. Sigue pendiente: que vea los modelos y los efectos nuevos de cada arma y diga cuál retocar, que pruebe la ofuda (si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos) y el joystick en el iPhone que fallaba. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).

## Antes · Efectos de cada arma como en las láminas (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** lámina del kanabō en seis versiones, «prosigue con el resto de armas» y «haz de nuevo el modelado del kanabō». Ficha: [vfx-tinta](../ftd/vfx-tinta.md).
- **Construido:** arcos abiertos con el filo que quema, mazazo con grietas de luz, un remate por rareza y una firma por arma. Yumi, tanegashima y shuriken estrenan estela. Modelo nuevo de las doce armas (`src/engine/armas.js`), de lo que se lanza y de los iconos, con el estilo del kanabō; el del Ō-oni también es nuevo, más gordo y con pinchos. Las armas del suelo son su silueta, del color de la rareza (`src/engine/siluetas.js`, generado con `tools/armas/siluetas.mjs`). La estela de nitō y kama ya no sale a trozos.
- **No tocado:** daño, alcance, ritmo, animaciones, botones, la ofuda y `main`.
- **Sin probar:** Android, gafas de verdad y una sala con otra persona.
- **Aviso:** los números están en `FORM` y `look` (`src/engine/ink-vfx.js`). Pasa `verify-laminas.mjs`, `verify-tinta.mjs`, `verify-destellos.mjs` y `verify-estela.mjs`.
- **Siguiente paso exacto:** Que Daniel vea el kanabō nuevo y las láminas de cada arma en el móvil y diga cuál retocar (la katana y el kanabō siguen su lámina; las demás, la misma idea). Y que pruebe la ofuda: si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos. Falta que se pruebe el joystick en el iPhone que fallaba. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).

## Antes · La bandada de la ofuda (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** talismanes que giran a tu alrededor, que los básicos lanzan y que vuelven; en común casi hay que apuntar, y mejorar el arma da más talismanes, más seguimiento y más básicos montado. Ficha: [ofuda-equilibrio](../ftd/ofuda-equilibrio.md).
- **Construido:** 3, 4, 5 o 6 talismanes girando según la rareza. Toques 1 · 1 · todos. El que acierta vuelve; el que falla tarda más. Montado, 3, 4, 5 o 6 básicos antes de bajarte. La Legendaria Letal baja de 230 a 176 contra uno y de 1005 a 629 en grupo; la común queda casi igual.
- **No tocado:** segundos de la montura, cargado, estilos, martillos, las demás armas, botones y `main`.
- **Sin probar:** Android, fps en móvil, gafas de verdad y una sala con otra persona.
- **Zombi atascado, arreglado (mismo día):** el camino deja 25 cm a cada lado y los zombis corpulentos miden hasta 29. Si uno quedaba parado rozando una esquina de frente, la empujaba para siempre. `navStep` lo saca ahora por el lado que asoma. Había 14 esquinas así en la ciudad, el bosque y el eclipse, y el farol de piedra del puerto; quedan 0. Prueba en `verify-puerto.mjs`.
- **Aviso:** los números están en `OFU` y `CRN`. Pasa `verify-bandada.mjs`, `verify-dedos.mjs` y `verify-talismanes.mjs`, y mide con `tools/equilibrio/basicos.mjs`.
- **Siguiente paso exacto:** Que Daniel pruebe la ofuda en el móvil: si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos. Y que vea las nueve monturas y diga cuáles retocar (el jabalí y la carpa ya los aprobó). Falta que se pruebe el joystick en el iPhone que fallaba. Con sus láminas: katana y demás armas. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).

## Antes · Límite de la montura de la ofuda (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** «limita la grulla» y «después de mandar 3 básicos te bajes obligado y lances la grulla». Lo del joystick y la grulla, solo en `dev`: no publicar en `main`. Ficha: [joystick-y-grulla](../ftd/joystick-y-grulla.md).
- **Construido:** al tercer básico saltas y la montura sale lanzada. La Legendaria dura 8 s, antes sin límite. Al bajar, 3 s de descanso por cada 8 volados. Ayuda del arma y hoja de equilibrio al día.
- **No tocado:** botones, daño, velocidad, dibujo de las monturas y `main`.
- **Sin probar:** Android, un iPhone de verdad, `verify-xr` y una sala con otra persona.
- **Aviso:** los números están en `CRN`. Pasa `verify-dedos.mjs` y `verify-monturas.mjs`.
- **Siguiente paso exacto:** Que Daniel pruebe la montura en el móvil: se acaba al tercer básico o a los 8 s en Legendaria. Y que vea las nueve y diga cuáles retocar (el jabalí y la carpa ya los aprobó). Falta que se pruebe el joystick en el iPhone que fallaba. El básico de la ofuda está estudiado y aparcado en ftd/ofuda-equilibrio.md: no tocarlo sin su sí. Con sus láminas: katana y demás armas. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).

## Antes · Monturas de papel según el dios del especial (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** «Ponte con las monturas primero», con su lámina de seis animales. Ficha: [monturas-papel](../ftd/monturas-papel.md).
- **Construido:** el especial de la ofuda monta un animal de papel, uno por dios: dragón, corcel, león, ciervo, jabalí, conejo, carpa y zorro; sin dios, una grulla nueva. El rōnin va sentado y dispara girando el tronco. Aura y explosión del color del dios. Los demás jugadores de una sala también la ven.
- **No tocado:** velocidad, altura, duración, daño, botones, mapas y `main`. El básico de la ofuda está estudiado y **aparcado** en [ofuda-equilibrio](../ftd/ofuda-equilibrio.md).
- **Sin probar:** Android, fps en móvil, gafas de verdad y una sala con otra persona.
- **Aviso:** los animales están en `MOUNTS` y sus colores en `PAL` (`src/engine/mounts.js`). Pasa `verify-monturas.mjs`.
- **Siguiente paso exacto:** Que Daniel vea en el móvil las nueve monturas y diga cuáles retocar (el jabalí y la carpa ya los aprobó). El básico de la ofuda está estudiado y aparcado en ftd/ofuda-equilibrio.md: no tocarlo sin su sí. Con sus láminas: katana y demás armas. Falta que se pruebe el joystick en el iPhone que fallaba, decidir si la montura Legendaria lleva tope, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · Joystick bloqueado en iPhone y grulla sin fin (en `dev`, 27 dic 2026, Claude Code)
- **Daniel:** pasó dos fallos que le contaron. Ficha: [joystick-y-grulla](../ftd/joystick-y-grulla.md).
- **Construido:** el joystick, la cámara y los botones se sueltan solos si el navegador pierde el dedo, y siempre al pausar o salir de la página. La cruceta del mando ya no se queda pulsada tras un menú. La grulla dura lo que marcaba al montar, abras el menú que abras.
- **No tocado:** cuánto dura la grulla (Legendaria sigue sin límite), botones, daño y `main`.
- **Sin probar:** un iPhone de verdad y `verify-xr` (faltan `iwer` y `@iwer/sem` en el equipo).
- **Aviso:** un control táctil nuevo que se mantenga pulsado debe usar `fGrab` y `fDrop`. Pasa `verify-dedos.mjs`.
- **Siguiente paso exacto:** Que se pruebe en el iPhone que fallaba, con el enlace de dev. Daniel decide si la grulla Legendaria lleva tope. Después, lo de antes: talismanes en el móvil, láminas de las monturas, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · Talismanes de papel según el dios y la rareza (en `dev`, 26 dic 2026, Claude Code)
- **Daniel:** mandó láminas de talismanes hechas con Gemini. Ficha: [talismanes-papel](../ftd/talismanes-papel.md).
- **Construido:** la ofuda lanza figuras de papel que aletean, una por dios. El borde dice la rareza y la estela lleva el color de la bendición. Sin dios: avión, grulla o fénix. Divina: fénix de oro. Terrorífica: cuervo con ojos en la estela. El golpe deja la mancha de su dios.
- **No tocado:** daño, alcance, ritmo, botones, animaciones, la grulla del especial, mapas y `main`.
- **Sin probar:** Android, fps en móvil, gafas de verdad y una sala con otra persona.
- **Aviso:** las figuras están en `SHAPES` y sus colores en `GODS` (`src/engine/paper.js`). Pasa `verify-talismanes.mjs`.
- **Siguiente paso exacto:** Que Daniel vea en el móvil los talismanes de cada dios y mande las láminas de las monturas; la primera, el dragón de Raijin. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · Destellos del arma según rareza y afilado (en `dev`, 26 dic 2026, Claude Code)
- **Daniel:** pidió destellos por rareza y afilado, y algo especial para la legendaria Divina y la Terrorífica. Ficha: [vfx-tinta](../ftd/vfx-tinta.md).
- **Construido:** común nada; rara azules; épica morados; legendaria dorados y del color de la bendición, también en la estela. Mejor afilada, más destellos. Divina: destellos que suben y corona de rayos. Terrorífica: ojos en la estela, destellos que el arma se traga y zarpazo. La ayuda de la forja lo explica.
- **No tocado:** daño, alcance, ritmo, botones, animaciones, mapas y `main`.
- **Sin probar:** Android, fps en móvil, gafas de verdad y multijugador.
- **Aviso:** los números están en `GLINT` (`src/engine/ink-vfx.js`). Pasa `verify-destellos.mjs`, `verify-tinta.mjs` y `verify-estela.mjs`.
- **Siguiente paso exacto:** Que Daniel vea en el móvil los destellos de cada rareza y las dos legendarias especiales, y diga si quiere más o menos. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · Efectos transparentes y con el color de su bendición (en `dev`, 26 dic 2026, Claude Code)
- **Daniel:** los efectos tapaban demasiado y no sabía si el color cambiaba con la bendición. Ficha: [vfx-tinta](../ftd/vfx-tinta.md).
- **Construido:** los efectos dejan ver la pelea y se aclaran solos cuando hay muchos. Ataque, cargado, especial, dash y esquiva perfecta salen cada uno del color de su bendición. El filtro de papel ya no los vuelve grises. Las ondas de los jefes son siempre rojas. La ayuda del juego lo explica.
- **No tocado:** daño, alcance, ritmo, botones, animaciones, mapas y `main`.
- **Sin probar:** Android, fps en móvil, gafas de verdad y multijugador.
- **Aviso:** la transparencia está en `OPA` (`src/engine/ink-vfx.js`) y el color en `inkHue`. Un material nuevo de efectos va en `fx` de `SUMIE.init`. Pasa `verify-tinta.mjs`.
- **Siguiente paso exacto:** Que Daniel vea en el móvil los efectos transparentes y con el color de cada bendición, y diga si los quiere más suaves o más vivos. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · Efectos de tinta con el estilo de la lámina de Daniel (en `dev`, 25 dic 2026, Claude Code)
- **Daniel:** «Re hazme todos los vfx de nuevo también», con una lámina de seis estelas de tinta. Ficha: [vfx-tinta](../ftd/vfx-tinta.md).
- **Construido:** estelas, golpes, sangre, polvo, ondas, poderes, estados, zonas, avisos y los nueve momentos grandes, todos con la misma hoja de dibujos. El editor enseña los mismos. También dos fallos de la ciudad que ya existían: un choque podía lanzarte a través de un muro, y el especial de la katana podía dejarte dentro de uno.
- **No tocado:** daño, alcance, ritmo, botones, animaciones, mapas y `main`.
- **Sin probar:** Android, fps en móvil, gafas de verdad y multijugador.
- **Aviso:** un efecto nuevo se hace con `INKV` (`SRINK`), no con mallas nuevas. Si lo cambias, pasa `verify-tinta.mjs` y `verify-estela.mjs`. Effekseer está borrado del repositorio, con el sí de Daniel.
- **Siguiente paso exacto:** Que Daniel vea en el móvil los efectos y los golpes nuevos, y diga cuáles quiere más fuertes o más suaves. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · Golpes cargados y en el aire (en `dev`, 25 dic 2026, Claude Code)
- **Daniel:** «Dale con los golpes cargados y en el aire». Ficha: [armas-exageradas](../ftd/armas-exageradas.md).
- **Construido:** posturas de carga, golpes cargados y picados nuevos en las ocho armas cuerpo a cuerpo (23 animaciones, todas en `editor.html`). El golpe sale de la postura de carga. Las rodillas ya no se doblan al revés al levantarse, con ninguna animación.
- **No tocado:** ritmo, daño, alcance, botones, combo de la katana, golpes de pared y `main`. Los originales de Daniel (`ka` y `mc`) siguen en `animaciones/anim-20261206-234801.json`.
- **Sin probar:** Android, fps en móvil, gafas de verdad y multijugador.
- **Aviso:** `gstWant` decide la postura y `src/engine/gestures.js` (`SRGES`) la coloca; el editor usa el mismo archivo. Si cambias una carga, un picado o `SRRIG.solve`, pasa `verify-cargados.mjs`, `verify-ronin.mjs` y `verify-editor-corriendo.mjs`.
- **Siguiente paso exacto:** Que Daniel pruebe en el móvil los golpes cargados y en el aire, junto con el arco, el cuerpo y los combos, y diga qué quiere más o menos exagerado. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · El yumi dispara con cuerpo de arquero (en `dev`, 25 dic 2026, Claude Code)
- **Daniel:** «El arco puedes hacerlo igual que el ranger de Lost Ark». Ficha: [armas-exageradas](../ftd/armas-exageradas.md).
- **Construido:** de perfil y con zancada, tres ráfagas distintas por turnos, tensar bajando el cuerpo, tiro cargado con retroceso y ráfaga en el aire. Corriendo, las piernas siguen la carrera y el tronco sigue apuntando. La cuerda se tira de verdad hasta la mano y se ve la flecha puesta. Las seis animaciones se editan en `editor.html`. Los cambios bruscos de rumbo se funden, con cualquier arma.
- **No tocado:** flechas, daño, ritmo, puntería, especial, botones, las demás armas y `main`.
- **Sin probar:** Android, fps en móvil, gafas de verdad y multijugador.
- **Aviso:** `bowStep` decide el gesto y `src/engine/bow.js` (`SRBOW`) lo coloca; el editor usa el mismo archivo. Si cambias el disparo del yumi, la carrera (`SRANIM`) o esas animaciones, pasa `verify-arco.mjs` y `verify-editor-corriendo.mjs`.
- **Siguiente paso exacto:** Que Daniel pruebe en el móvil el arco nuevo, las siete armas cuerpo a cuerpo y el cuerpo, y diga qué quiere más o menos exagerado. Falta su opinión del aguante en las paredes. Después, golpes cargados y en el aire o r2-7 (2 o 3 cámaras para que elija), y r2-8.

## Antes · Cuerpo y manos nuevos, y combos de siete armas (en `dev`, 25 dic 2026, Claude Code)
- **Daniel:** pidió rehacer las armas con Lost Ark como referencia, arreglar cómo se deforma el cuerpo y, después, las manos («están fatal»). Fichas: [ronin-deformaciones](../ftd/ronin-deformaciones.md) y [armas-exageradas](../ftd/armas-exageradas.md).
- **Construido:** malla y pesos nuevos, puños modelados que agarran el mango, muñeca sin gancho, codo fuera del pecho y combos nuevos en maza, nitō, ōdachi, naginata, tekkō, kusarigama y kama, cada mano con su propio recorrido. Al acabar un golpe, la rodilla ya no salta: el impulso que queda no cuenta como carrera.
- **No tocado:** katana, cargados, golpes en el aire, armas de disparo, daño, botones y `main`.
- **Sin probar:** Android, fps en móvil, gafas de verdad y multijugador.
- **Aviso:** si tocas la malla o la mano, sigue la ficha y pasa `ronin-malla.test.js`, `verify-ronin.mjs` y `verify-taller.mjs`. Si tocas un golpe, `verify-armas.mjs` y `verify-ronin.mjs`. `verify-eclipse.mjs` y `verify-xr.mjs` fallan a veces por azar desde antes: detalle en la ficha de armas.
- **Siguiente paso exacto:** Que Daniel mire en el móvil las siete armas nuevas, el cuerpo y las manos, y diga cuáles quiere más o menos exageradas. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · Katana exagerada para probar (en `dev`, 25 dic 2026, Claude Code)
- **Daniel:** «Más exagerada y más fluida y dinámica, pero añádela directamente para probarla». Ficha: [katana-exagerada](../ftd/katana-exagerada.md).
- **Construido:** los tres tajos de la katana acaban abajo y abiertos, el tercero salta al girar, y el cuerpo sigue moviéndose tras el golpe hasta que haces algo. El editor aleja la vista en las zancadas largas.
- **No tocado:** ritmo, daño, distancia, a quién da, resto de armas, botones y `main`.
- **Sin probar:** Android y fps. Falta que Daniel la apruebe.
- **Aviso:** `layer.act` (cuándo se encadena) y `layer.free` (cuándo acaba el ataque) viajan en la animación; lo de después es solo dibujo (`P.rec`, `recStep`). Si cambias `updateKF`, `startKF` o esos tajos, pasa `verify-katana.mjs`. Los tajos anteriores siguen en `animaciones/anim-20261206-234800.json`.
- **Siguiente paso exacto:** Que Daniel pruebe la katana en el móvil y diga si la quiere así, más o menos exagerada. Si le gusta, r2-6 sigue con maza y nitō. También falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · Andar por las paredes y subir solo a los tejados (en `dev`, 24 dic 2026, Claude Code)
- **Daniel:** pidió poder subir solo a los tejados, quitar lo de clavar la espada, andar por las paredes y poder mejorarlo. Ficha: [andar-por-paredes](../ftd/andar-por-paredes.md).
- **Construido:** correr por las paredes con aguante, subida automática a bordes y aleros, dos mejoras en el árbol (62 en total), Sandalias con aguante, ventana bajo los aleros y aro entero.
- **No tocado:** botones, mapas, gancho, daños ni las animaciones de Daniel.
- **Sin probar:** Android y fps.
- **Aviso:** si cambias `moveBody`, `ledgeClimb`, `poseStep` o un tejado de la ciudad, pasa `verify-paredes.mjs` y `verify-ronin.mjs`.
- **Siguiente paso exacto:** Que Daniel pruebe las paredes en el móvil y diga si el aguante le parece bien. Después sigue R2: r2-6 cuando apruebe la propuesta de katana, r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · R2 empezada: golpe recibido y estela curva (en `dev`, 24 dic 2026, Claude Code)
- **Ficha:** [animaciones-con-vida](../ftd/animaciones-con-vida.md). Hechas r2-1 y r2-5.
- **Construido:** postura al recibir un golpe (leve y fuerte, según la dirección) y estela curva en las animaciones hechas a mano, igual en juego y editor.
- **No tocado:** las animaciones de Daniel, daños, zonas de golpe, empujones ni controles.
- **Sin probar:** Android y fps.
- **Aviso:** si cambias `hurtPlayer`, `actClip` o `targetPose`, pasa `verify-ronin-golpe.mjs`. Si cambias `updateKF`, `kfHits` o `trailStep`, pasa `verify-estela.mjs`.
- **Siguiente paso exacto:** r2-6, katana primero: enseñar a Daniel una propuesta antes de tocar sus tajos. Después r2-7 (2 o 3 cámaras para que elija) y r2-8.

## Antes · R1 cerrada: el editor enseña lo que hace el juego (en `dev`, 24 dic 2026, Claude Code)
- **Ficha:** [editor-fiel-al-juego](../ftd/editor-fiel-al-juego.md). Hechas de r1-1 a r1-8. Daniel lo ha probado: «Se ve igual».
- **Construido:** un reproductor único (`SRKF`), toques que no mueven, codos activados de serie, física fiel, Quieto / Corriendo, ocho huecos nuevos y la pantalla nueva (r1-5, boceto aprobado por Daniel).
- **No tocado:** daños, enemigos, mapas, jefes y botones del juego. Las 9 animaciones de Daniel siguen iguales.
- **Medido:** arrastrar con la CPU ×4 va sin tirones; solo el primer arrastre tras abrir tarda ~0,25 s.
- **Sin medir:** fps en un Android.
- **Sin hacer:** pestañas comunes con `shaders.html` y `modelo.html`, y acceso al editor desde el juego (A4-A6 de `sdd/specs/editor-navegacion.md`). No estaban en el boceto.
- **Aviso:** un botón nuevo en el editor va dentro de «Más». Pasa `verify-editor-pantalla.mjs`: no deja que nada se corte ni tape el cuerpo.
- **Aviso:** no escribas otro muestreo de clips en el editor ni en el juego; todo pasa por `src/engine/anim-sample.js`. Si lo tocas, pasa las cinco `verify-editor-*.mjs`.

## Antes · v1.9 publicada en `main` (23 dic 2026, Claude Code)
- **Daniel:** «Publicalo todo en main también». Sale todo lo que había en `dev`: Campaña 2, R0, esqueleto de Mixamo y salto de obstáculos. Ficha: [publicar-v1-9](../ftd/publicar-v1-9.md).
- **Probado antes de publicar:** 420 unitarias, las 16 `verify-*.mjs` y la web oficial simulada en móvil (cinco mapas).
- **No tocado:** en la web oficial, el protagonista 3D y los números de daño siguen apagados por defecto.
- **Sin medir:** fps en un Android.
- **Siguiente paso exacto:** R1 (editor), **solo cuando Daniel lo diga**.

### Saltar obstáculos con las dos manos (23 dic 2026, Claude Code)
- **Lo pidió Daniel.** La animación de saltar obstáculos pequeños es la de su otro proyecto, con mano izquierda y mano derecha. Ficha: [ronin-esqueleto-mixamo](../ftd/ronin-esqueleto-mixamo.md).
- **Construido:** clip `valla` y su espejo, elección de mano, mano clavada en el borde y arma a la espalda que gira con el cuerpo.
- **No tocado:** cuándo salta, cuánto tarda y a dónde llega; trepar muros altos; ataques.
- **Probado:** 420 unitarias, las 16 `verify-*.mjs` (nueva: `verify-vault.mjs`), el robot y capturas con las 12 armas.
- **Sin probar:** Android y gafas de verdad.
- **Aviso:** si cambias `P.vault`, `targetPose` o `poseStep`, pasa `verify-vault.mjs` y `verify-ronin.mjs`.

### v1.9 preparada en `dev` (23 dic 2026, Claude Code)
- **Daniel, tras la lista de qué probar:** «Creo que va bien todo».
- **Construido:** número, fecha y notas de la v1.9. Ficha: [publicar-v1-9](../ftd/publicar-v1-9.md).
- **Probado:** 418 unitarias, las 15 `verify-*.mjs` y la web oficial simulada en móvil (cinco mapas, sin errores ni archivos que falten).
- **No tocado:** equilibrio y contenido. En la web oficial, el protagonista 3D y los números de daño siguen apagados por defecto.
- **Sin medir:** fps en un Android.

### El rōnin con esqueleto de Mixamo (23 dic 2026, Claude Code)
- **Lo pidió Daniel.** Adelanta r2-2, r2-3, r2-4 y r2-9. R1 sigue sin empezar. Rama `r0-ciudad`, carpeta `.worktrees/stick-ronin-r0`.
- **Construido:** 22 huesos de largo fijo y 18 animaciones de Mixamo para moverse. Ficha: [ronin-esqueleto-mixamo](../ftd/ronin-esqueleto-mixamo.md).
- **No tocado:** los ataques, cargas y especiales (la puerta r2-6 sigue: Daniel aprueba la katana primero), los zombis y los jefes.
- **Probado:** unitarias, `verify-ronin.mjs` con las 12 armas, las demás `verify-*.mjs` y el robot. Capturas de correr, saltar, rodar, trepar, voltereta y muerte.
- **Sin probar:** Android y gafas de verdad.
- **Aviso:** si cambias `P.J`, `targetPose` o `poseStep`, pasa `node tests/e2e/verify-ronin.mjs` (10 s).

### Fase R0, la ciudad no te atasca (22-23 dic 2026, Claude Code)
- **Plan:** [Que se sienta bien](../planes/que-se-sienta-bien.md). Rama `r0-ciudad`, carpeta `.worktrees/stick-ronin-r0` (una regla del proyecto no deja crearla fuera de `.worktrees/`).
- **r0-1 hecha:** `moveBody` ya no empuja a nadie bajo el suelo ni dentro de la terraza que pisa; si no hay salida, vuelve a la última posición válida. Además, por debajo de -0,6 el jugador vuelve a `P.safe`.
- **r0-2 hecha:** quien lleva medio segundo sin avanzar busca un camino andando (`navStep` en `index.html`; `navTo`, `navNext` y `navLine` en `src/engine/physics.js`) y rodea el obstáculo. El cálculo es uno para todos y va a trozos de `NAV.max` casillas por paso. `wStuck` cuenta como atascado a quien está cerca pero con un muro en medio. En `forZ`, quien trepa un muro lo corona antes de lanzarse (antes chocaba y caía una y otra vez).
- **r0-3 hecha:** el robot (`tests/e2e/playtest-bot.mjs`) encuentra Chrome en cualquier equipo, juega sin dibujar, corre en círculos y avisa si una oleada se cuelga 150 s. Al usarlo salieron fallos del juego, ya arreglados: onis, minijefes y Ō-oni parados tras un muro (`ykSteer`, `ooniLeap`: ahora salta también a azoteas), arqueros tapados que no buscaban sitio (`kgZAI`) y especiales de la kama y el shuriken que te dejaban dentro del muro del borde (`blinkTo`). Además, el Ō-oni ya baja de un tejado bajo si estás justo debajo, y caer por fuera del borde ya no te deja metido en la terraza (`edgeBack`). El ciempiés de la oleada 15 se quedaba parado 1 de cada 5 veces; ahora trepa por encima de lo que le estorba (118 de 118 llegan, antes 97). Karura (oleada 10) se quedaba en las escaleras y casi nunca te alcanzaba desde lejos (21 de 118); ahora vuela a un claro junto a ti si no avanza (`karuraClear`, 118 de 118). Un zombi lanzado al canto de un escalón se quedaba aturdido para siempre, y otro daba saltitos contra el zócalo de una casa (80 de 80 las rodean, antes 72).
- **r0-4 hecha:** no fallaba el juego, sino las pruebas. Fragua: se abría la forja a mitad de prueba porque la oleada estaba vacía. Contratos: el zombi de prueba salía acorazado el 6 % de las veces y el juego seguía corriendo entre comprobaciones. 20 de 20 repeticiones en verde con el equipo cargado. Mesa AR: un golpe apartaba al jugador del arma del suelo y la tarjeta se cerraba, como debe; la prueba deja otra a sus pies (11 de 12; en la otra se cayó Chrome solo). Dos pruebas unitarias largas tienen más de 5 s de margen.
- **Probado:** `node tests/e2e/verify-ciudad.mjs` y las demás `verify-*.mjs`. Robot con el código final: 72 partidas (40 con cuenta nueva y 32 con el árbol al máximo), ninguna oleada colgada y ningún error. Monstruos de incursión: 144 de 144 llegan (antes 113). Ō-oni: 36 de 36 (antes 19).
- **Para R3:** en lo alto de la pagoda (22-27 m) ningún enemigo sube: es un sitio seguro. Correr sigue bastando para que casi no te den.
- **Avisos:** las fases van de una en una. Las cifras marcadas como propuesta las confirma Daniel. Sin mapas, jefes ni armas nuevos hasta cerrar R3.
- **Sin probar:** nada de esto se ha medido en un Android real.
- **Registro completo:** [2026-12-22-r0-ciudad](../../raw/worklog/2026-12-22-r0-ciudad.md).

## Relevo anterior · Campaña 2 (15 dic 2026, Claude Code)
- **En `dev`:** c2-1 (fallos de la auditoría), c2-2 y c2-3 (equilibrio y dioses; sin partidas largas de comprobación) y c2-6 (objetivos dentro de la oleada), y c2-10 (sellos de calamidad, sello dorado y altar), los modelos del cangrejo, el coloso marino y el rey oni (sin usar aún), c2-7 (mapa del Puerto Fantasma con marea, cangrejo acorazado y jefe Umibōzu) y c2-4 (el poder se ve en arma, estela, rōnin y cartas; el adorno del shinobi apenas se ve). También los modelos de Puerto y Fragua (43 piezas), aún sin usar en el juego; flojas: `mena_volcanica` (rehacer), `craneo_oni` y `puerta_oni`. Prueba: `node tests/e2e/verify-c2.mjs`.
- **También en `dev` (15 dic):** c2-5 (despertar de armas, 12 evoluciones) y c2-8 (Fragua volcánica, mapa 3, con escoria y menas volcánicas, y el jefe Shuten-dōji con dos fases).
- **También en `dev` (15 dic, tarde):** c2-9 (Eclipse del santuario roto, mapa 4, con clima de dioses corruptos y el jefe Yamata-no-Orochi). **La Campaña 2 está completa en `dev`.**
- **Sin hacer:** monjes herreros de la Fragua; Orochi sin modelo GLB (cuellos de placas) y fuera de `TEKGUARD`/`KUSA_BOSS`; hoja de equilibrio sin actualizar.
- **Dojo:** todo lo de la Campaña 2 se prueba desde el dojo: los cinco mapas, marea y clima, cangrejos, Umibōzu, Shuten y Orochi, rareza, afilado y despertar del arma, y los tres objetivos.
- **Siguiente paso:** que Daniel pruebe en el móvil Puerto, Fragua, Eclipse y despertar; pulir lo que diga y, con su aprobación, publicar en `main` como v1.9.
- **Avisos:** `verify-fragua` falló 1 de 4 veces (charco de fuego); la cámara deja a Orochi a medio salir si el rōnin está lejos; los 12 efectos del despertar no se han mirado uno a uno en combate; fps de la Fragua sin medir; `verify-contratos.mjs` falló 1 de 4 veces (intermitente, sin investigar); las rayas rojas de la marea pueden ser demasiado fuertes; el adorno del shinobi apenas se ve; el torii del norte tapa al Umibōzu y su ola casi no se ve con la cámara cerca; `npm run test:e2e` da 403 cuando se agota la API pública de GitHub (60 por hora), no es del código.
- **No se hizo a propósito:** encender el protagonista 3D en la web oficial (B-20); Daniel dijo que no.

## ⚠️ DIRECCIÓN ACTUAL (8 dic 2026)

**Stick Rōnin es un survivor hack-and-slash de oleadas.**
- Daniel descartó el Modo Historia (brawler estilo Sekiro): no le gustó, y se quitó de `index.html`. **No vuelvas a crearlo.**
- De Historia solo se reciclan ideas para la Arena: avisos 危, postura y ejecución 忍殺 en jefes, y game feel por niveles.
- **Menos botones:** no añadas botones táctiles nuevos sin hablarlo con Daniel.
- Todo se construye dentro de `index.html`, reutilizando lo que ya existe.

---

## 0. Último relevo (14 dic 2026 · 19:05)

- **Auditoría autónoma multi-agente de 5 h sobre `dev` (`006c01c`, base `v1.8`, sin tocar `main` ni `index.html`):**
  - Creado bot de playtesting real en Chrome headless [tests/e2e/playtest-bot.mjs](../../../tests/e2e/playtest-bot.mjs) y ejecutadas **>100 partidas reales + 20.000 simulaciones Monte-Carlo** cubriendo las 12 armas, 8 dioses Kago, 12 estilos `Ryū` Nv 5, 5 bandas del Árbol v2, 4 saltos `道`, Bosque + Prestigio + `難×3`, Asedio, desbloqueo del suelo `WPU`, `Guardar → page.reload() → Continuar`, auditoría táctil `412×915` y FPS móvil `CPU ×4` (Ciudad `19,6 FPS` vs Bosque `9,1 FPS`).
  - Documentados **20 bugs/hallazgos verificados (`B-01..B-20`)** en `02-DOCS/raw/worklog/2026-12-14-playtest-5h-campana2.md`, redactado el **Plan Maestro «2.ª Campaña por venir»** en `02-DOCS/wiki/planes/segunda-campana.md` y añadida la fase **`C2 · 2.ª Campaña por venir` (`c2-1..c2-10`)** en `roadmap-data.js` y `02-DOCS/wiki/gdd/roadmap.md`.
- **No tocado:** `index.html`, módulos del motor y rama `main` (v1.8 intacta).
- **Siguiente:** Daniel revisa `02-DOCS/wiki/planes/segunda-campana.md` y la nueva fase `C2` en `roadmap.html`, y aprueba empezar por el parche crítico `c2-1` en `dev`.

### Relevo anterior (13 dic 2026 · 23:59)

- **Publicado:** v1.8 en `main`, aprobada por Daniel, y v1.8.1 (14 dic): estilo tinta encendido por defecto en la web oficial; el protagonista 3D sigue apagado allí.
- **Construido (Mesa AR):** altura del mapa ajustable al confirmar la zona y en la pausa, el escenario que tapa al rōnin se deshace como el borde, y giro continuo con el stick derecho.
- **Probado:** Vitest 162/162, `verify-xr.mjs` (emulador) y `verify-all.mjs`. **No** en el Quest real.
- **No tocado:** equilibrio, menús de móvil y PC (la ventana de la pantalla funciona igual).
- **Aviso:** en AR el mapa puede estar girado respecto a la zona (`XRS.rot`). Para saber qué se ve, usa `XRS.sees`.
- **Siguiente:** Daniel prueba desde la silla: altura, velocidad de giro y tamaño del hueco.

### Relevo anterior (13 dic 2026 · 23:30)

- **Construido:** interfaz sin kanji (155 dibujos, fuente `assets/fonts/sr-dibujos.ttf` hecha con `tools/iconos`), árbol del rōnin dibujado como un árbol (móvil, PC y Mesa AR), cartas con el dibujo grande; en AR, tienda y cofre con las manos, vida y gancho recolocados y límite del mapa.
- **Probado:** Vitest 156/156, `verify-xr.mjs` (emulador) y `verify-all.mjs`. **No** en el Quest ni en un Android real.
- **No tocado:** números de equilibrio, `roadmap.html` y las palabras japonesas en letras latinas (resuelto a las 23:55: todos los términos están en español; equivalencias en `CLAUDE.md`. La hoja de equilibrio aún usa los nombres antiguos).
- **Aviso:** un kanji en un texto del juego es el código de un dibujo. Si añades uno nuevo, dibújalo en `tools/iconos/dibujos.py` (lo comprueba `tests/unit/dibujos.test.js`).
- **Siguiente:** Daniel dice qué dibujos no se entienden y cómo se ve el árbol en las gafas.

---

## 1. Foto actual (8 dic 2026 · 23:15)

- **Publicado en `main`:** v1.8.1 (14 dic 2026), con todo lo que había en `dev`. Lo de abajo ya está publicado.
- **En `dev`:** dash con cargas y Modo Historia retirado (4245302), avisos 危 (241be52), dificultad desde la oleada 10 (8c17c29), cofres 箱 y objetos 道具 (3451ed9), postura 体幹 y ejecución 忍殺 en jefes (617d47d), árbol del rōnin v2 (ver registro de relevos).
- **Fase activa:** F1 · Combate más claro. Ver [roadmap.md](roadmap.md).

---

## 2. Qué SÍ está construido y verificado vs Qué NO

### ✅ Construido y verificado (dev)
- **Especial + dash en el mismo botón (LANZAR):**
  - si el especial está listo, sale el especial;
  - si no, el botón gasta una de las **2 cargas de dash**, que vuelven de una en una (`DASHC`: 1,25 s; más rápido con la velocidad de recarga y la bendición de dash).
  - Antes el dash era ilimitado, con 0,45 s de espera entre uno y otro.
  - Código: `DASHC`, `dashRC`, `dashRecharge`, `dashEmpty`, `pipsHUD`, `#dpips`.
- **Estado del botón:** 3 puntos encima de LANZAR (`#dpips`): el rojo es el especial y se llena mientras recarga; los blancos son las cargas. Sin cargas, el botón se sacude (`.dce`) y se atenúa.
- **Esquiva perfecta 避** (`kgPerfect`): ahora también devuelve una carga y da un destello negativo breve (`negFlash`, `#negFx`, con el interruptor Destellos).
- **Bendiciones de dash:**
  - Inari (doble paso): el segundo dash no gasta carga.
  - `KS.dcd` reduce la recarga de las cargas.
- **Modo Historia retirado:** fuera `STORY`, el Callejón (mapa 2), los botones 守/◎, las teclas L/F y el botón 物 Historia.
  - En el editor, fuera el clip `katana:guard` (`GEN_V` g14 lo limpia de la biblioteca del móvil).
  - `engine/story-core.js`, `src/story/` y sus tests siguen en el repo, sin cargarse en el juego, para reciclar la postura.
- **Avisos 危** (`PERIL`, `peril`, `perilStep`, `perilDraw`, `perilLabels`): antes de los ataques fuertes de onis (aka, ki, midori), Ō-oni y Karura sale 危 encima y una zona roja en el suelo (círculo, cono o línea) que se llena hasta el golpe. Si el ataque se cancela (aturdido), el aviso desaparece.
- **Postura 体幹 y ejecución 忍殺 en jefes** (`BPO`, `bpoAdd`, `bpoBreak`, `bpoStun`, `bpoExec`): Ō-oni y Karura tienen una barra amarilla bajo la vida (`#bossBar em`).
  - Se llena con cada golpe (`BPO.hit` 0,04; por la espalda 0,075; proyectiles 0,015) y con la esquiva perfecta (0,25). Baja sola tras 2,5 s sin golpes.
  - Llena: aturdido 3,2 s (Karura cae al suelo), 忍殺 parpadeando encima. El siguiente golpe quita el 18 % de su vida máxima (tinta roja, cámara lenta). Luego 6 s sin acumular.
  - No se rompe mientras te tiene agarrado o te lleva volando. No usa `engine/story-core.js`.
- **Cofres 箱 y objetos 道具** (bloque «COFRES» de `index.html`: `CH`, `DOGU`, `DGREC`, `chestKill`, `chestSpawn`, `chestStep`, `chestOpen`, `chRoll`, `chRender`, `KGH.chGo`):
  - Las bajas llenan la barra 箱 del marcador (zombi 1, mini 0,5, yokai 3). Cada `CH.need(n)` = 30·1,25ⁿ aparece un cofre en el suelo a 6-13 m, como mucho 3 a la vez, con columna de luz y marca 箱 que se pega al borde. Los jefes sueltan un cofre dorado con 3.
  - Pisarlo pausa el juego y lo abre (animación de caja, tapa y cartas). Da un objeto nuevo o sube uno tuyo (60 %, con preferencia por los que ya tienen pareja). Nivel 1-5, 6 huecos.
  - 10 objetos: Tsuba ⚔ daño, Dō 🛡 defensa, Waraji 👣 movimiento, Uchiwa 🪭 empuje y especial, Magatama 🟢 crítico, Maneki-neko 🐱 oro y cofres, Hyōtan 🍶 regeneración, Kōro 🪔 recarga, Taiko 🥁 velocidad de ataque, Juzu 📿 alcance. Se aplican en `kgCalc`.
  - **Transformaciones:** cada pareja (`DGREC`) a nivel 3 da su Henge (Oni, Tengu, Kitsune, Ryū, Shinobi) sin necesidad de kamon (`RUN.kg.hgI`). Todo al máximo: +5 魂, +25 de vida y oro.
  - Se guarda en la partida (`dogu`, `chN`, `chK`, `chQ`, `hgI`). Los cofres del suelo vuelven a salir al continuar (otra posición). Solo en partida normal.
  - HUD: iconos de los objetos con su nivel y «箱 x %». Códice con todos los objetos y sus parejas.
- **Árbol del rōnin, 4.ª rama 宝 Tesoro:** Olfato (cofres un 6 % antes, ×4), Equipaje (empiezas con un objeto, ×2), Cofre dorado (+8 %, ×3), Alforja (+1 hueco), Atajo (transformaciones a nivel 2).
- **Dificultad desde la oleada 10** (`KG.late`, `lateK`): por cada oleada pasada la 10, +7 % de vida (zombis y yokai), +6 % de daño recibido, +2 % de velocidad de zombi (tope ×1,3) y +1,2 puntos de campeón (tope 25 %). Oleada 20: vida ×1,7, daño ×1,6.
- **Textos:** menú ℹ (secciones «Especial y dash», «Avisos 危», «Postura 体幹 y 忍殺» y «Cofres 箱»), cartel de bendiciones y controles de teclado.
- **Locomoción procedural de enemigos (`f2-7`):**
  - `engine/gpu-crowd.js` (`SRCrowd`): ampliado de 2 a **6 marchas procedurales variadas** (shambler, runner agresivo, cojera izq., cojera dcha., pesado, frenético) horneadas en GPU (~135 KB VRAM, 0 CPU extra).
  - `engine/procedural-locomotion.js` (`SRLoco`): IK analítico de 2 huesos en piernas + **Foot Locking** en espacio mundo (cero patinaje) + muelles en pelvis/torso (*lean*, *bank*, *bob*, *hit-react* aditivo) + brazos reactivos para los enemigos cercanos.
- **Jefe nuevo Ōmukade 大百足 (`f2-3`):**
  - `engine/worm-boss.js` (`SRWorm`): cadena Verlet de 18 segmentos con restricciones de distancia y ángulo máximo, deslizamiento por obstáculos con `SRPhysics`, **36 patas IK** en onda metacrónica, renderizado `InstancedMesh` Sumi-e (carcasa negra + espinas y mandíbulas bermellón).
  - **v2 (9 dic 2026, Claude):** silueta de ciempiés yokai (placas acorazadas facetadas que se solapan con quilla roja lacada y pinchos laterales, cabeza roja plana con ocelos, antenas de 6 artejos que ondean, forcípulas que se abren, patas rojas de fémur + tibia + uña negra y patas largas en la cola; 8 llamadas de dibujo). Cadena 3D que **trepa las terrazas** pegada a la roca: la cabeza (`crawlHead`) trepa si el jugador está más alto o si lleva 0,25 s atascada (obstáculos ≤ 2,6 m), rodea las paredes y nunca las vallas del borde; el cuerpo sigue el **rastro** de la cabeza (sube por donde subió) y no atraviesa cajas. Si se estrella contra una pared en la embestida, queda aturdido 1,1 s. Pruebas: 8 en `tests/unit/worm-boss.test.js` (trepar, no atravesar, rodillas hacia su polo, huesos de largo fijo, pies sin patinar). Móvil simulado (CPU ×4) con 47 zombis: 53,8 fps.
  - Integrado en `index.html`: sale en la oleada 15 (rotando con Ō-oni y Karura) y también se puede invocar al instante en el **Dojo** (`大百足 Ōmukade`). Usa avisos `危` (`PERIL`: embestida lineal y látigo circular), postura `体幹` (`BPO`) y ejecución `忍殺` (que además **corta segmentos de la cola** con tinta y chispas).
- **Pruebas:**
  - `npm test` **41/41** en verde (incluye 5 tests de `SRLoco`/`SRCrowd` y 3 de `SRWorm`).
  - Playwright Chrome real: `verify-all.mjs` + `verify-procedural.mjs` (0 errores JS, capturas visuales `procedural-loco.png` y `omukade-boss.png` inspeccionadas).

- **Árbol del rōnin v2** (diseño y pruebas en `02-DOCS/wiki/ftd/arbol-ronin-v2.md`): 7 ramas y 60 nodos. Recursos 🪙 角 霊 桜 印 y 58 logros. Bestiario con enemigos que se desbloquean y se pueden apagar, más los zombis nuevos 爆 y 狂. Salida en las oleadas 5, 10, 15 y 20, y retos 難.
  - Playwright: cuenta nueva sin bestiario; compras, encender y apagar, salida en la 5 con bendiciones extra, aviso de logro, ingreso de recursos y pantallas en 412×860, 915×412 y 740×360 sin errores. `npm test` 33/33 y e2e en verde.

- **Hero VFX 墨 (10 dic 2026):** `SRVFX` sobre EffekseerForWebGL, 9 efectos Sumi-e en 11 ganchos, dibujados dentro de `SUMIE`; ver `02-DOCS/wiki/ftd/hero-vfx-effekseer.md`.

### ⬜ NO construido todavía
- Ajustar los costes del árbol v2 tras probarlo, qué hacer con los recursos sobrantes, y el ranking no distingue las salidas en oleada alta.
- Prueba en el Android de Daniel de todo lo de dev.
- Hoja de equilibrio: faltan las cargas del dash, `KG.late`, los cofres y la postura.
- F1-3 (HUD con menos botones) y F1-6 (game feel por niveles completo).
- Postura en onis normales (solo jefes por ahora).
- Fases F2 (contenido y progresión: incluido plan nuevo `f2-7` locomoción procedural Foot-IK/SRCrowd y `f2-3` jefe Ōmukade 大百足) y F3 (rendimiento móvil).

---

## 3. Siguiente paso exacto al retomar

1. Daniel prueba en Android: https://raw.githack.com/Dsmethy-meshed/stick-ronin/dev/index.html
   - Dash con cargas y esquiva perfecta.
   - Avisos 危 y postura 忍殺 en jefes (oleadas 5 y 10).
   - Cofres: ¿salen a buen ritmo? ¿se entienden las parejas?
   - ¿Pasada la oleada 10 ya cuesta sobrevivir?
2. Ajustar `CH.need`, `BPO`, `KG.late` y `DASHC` con sus notas.
3. **F1-3:** revisar el HUD táctil. **F1-6:** terminar el game feel por niveles.
4. Actualizar la hoja de equilibrio.
5. Árbol v2: ¿se entiende? ¿los costes van a buen ritmo? ¿la salida en la oleada 10 compensa?
6. **Mesa AR 卓:** Daniel abre el enlace de dev en el Quest Browser de sus Quest 3 → 🥽 Mesa AR. ¿Tamaño cómodo? ¿Se ve al rōnin? ¿Va fluido en la oleada 10?

---

## 4. Registro de relevos (más reciente arriba)

### 2026-12-13 18:40 · Claude Code
- **Hecho:** forja en la mano en la Mesa AR (piedra que se frota, martillo, sello del resultado) y tarjeta del arma del suelo, que en AR no existía. Detalle en `02-DOCS/wiki/ftd/mesa-ar-quest.md`.
- **Probado:** Vitest 148/148, `verify-xr.mjs` y `verify-all.mjs` sin fallos (emulador).
- **No tocado:** reglas y números de la forja, la forja de móvil y PC, tienda y cofres (en AR siguen con el panel de siempre).
- **Siguiente:** Daniel la prueba en el Quest: altura del banco, cuánto hay que frotar y fps.

### 2026-12-13 17:30 · Claude Code
- **Hecho:** `tools/servidor-quest.py`: el juego por HTTPS en la WiFi de casa, para cuando el operador bloquea githack (días de fútbol). Carga probada en Chrome desde la IP local. El juego no cambia.
- **No probado:** desde el Quest.
- **Siguiente:** Daniel prueba la Mesa AR en el Quest y dice los fps en la ciudad y en el bosque.

### 2026-12-13 16:30 · Claude Code
- **Hecho:** Mesa AR 卓: escaneo de la habitación, zona de juego dibujada a mano (`dragZone`, `zoomRange`), jugar desde cualquier lado (`headDir`), sin popping (`XRS.sees`, `arTown`), borde en piezas y humo (`installEdge`, `XR_SMOKE`).
- **Probado:** Vitest 139/139, `verify-xr.mjs` y `verify-all.mjs` en el emulador.
- **No probado:** nada de esto en el Quest real (fps, escaneo, popping).
- **Aviso:** los sombreadores del borde van en `THREE.ShaderChunk` y solo actúan con más de 4 planos de recorte. Un mapa u objeto nuevo en AR debe pasar por `XRS.sees` o `arTown`.
- **Siguiente:** Daniel prueba con `?ardebug=1` y da los fps en la ciudad y en el bosque. Detalle en `02-DOCS/wiki/ftd/mesa-ar-quest.md`.

### 2026-12-13 12:00 · Claude Code
- **Hecho:** Mesa AR 卓: cartas en arco a tu alrededor y elección de un puñetazo (`arcMenu`, `punchStep`, `burst` en `src/engine/xr-table.js`); láser al soltar el gatillo.
- **No tocado:** escaneo de la habitación, zoom, popping y borde del mapa (pedidos por Daniel el 13 dic; plan en `02-DOCS/wiki/sdd/plans/mesa-ar-inmersion.md`).
- **Siguiente:** visto bueno de Daniel al plan; probar el puñetazo en el Quest.

### 2026-12-11 12:00 · Claude Code
- **Hecho:** Mesa AR 卓, tras la prueba de Daniel en el Quest 3.
  - Menú 3D estilo tinta (`T.drawMenu` en `src/engine/xr-table.js`): láser + gatillo/pellizco, toque con la yema o la punta del mando, stick un hueco (`gridNav`).
  - Sin agarre lateral: recolocar y seguir al rōnin en la pausa (`#bArPlace`, `#bArFol`) y en los clics de stick.
  - Popping: `T.preRender` rehace la cámara unión de los ojos (`cameraAutoUpdate=false`); `arWarm` precompila sombreadores.
  - Interfaz con `ShaderMaterial` (no la recortan los `clippingPlanes`); el fondo del panel rehace su textura al cambiar de alto.
  - Pruebas: Vitest 118/118 (`tests/unit/xr-menu.test.js` nuevo), `verify-xr.mjs` con láser y toque, `verify-all.mjs` OK.
- **No tocado:** combate en AR, rendimiento, `main`.
- **Siguiente:** que Daniel lo pruebe en el Quest (manos, vibración, distancia del panel, popping). Detalle en `02-DOCS/wiki/ftd/mesa-ar-quest.md`.

### 2026-12-10 23:00 · Claude Code
- **Hecho:** Mesa AR 卓 para Meta Quest 3 (realidad mixta con passthrough).
  - `src/engine/xr-table.js` → `engine/xr-table.js` (`SRXR`) y bloque XR en `index.html` (`ARM`, `XRS`, `arEnter`/`arExit`, `arCamera`, `arPanels`).
  - El mundo no se escala: la cámara cuelga de un rig con la inversa del tablero.
  - Mandos del Quest → mando virtual `xr-quest` (mismo `pollPad`, sin tocar el perfil Bluetooth).
  - HUD y menús en paneles sobre la mesa.
  - De paso: las cartas `.kcard` ya se eligen con mando, y `FS.tap` no gasta el gesto del botón 🥽.
  - Detalle en `02-DOCS/wiki/ftd/mesa-ar-quest.md`.
- **Probado:**
  - Vitest 101/101 (20 nuevos).
  - `npm run test:xr` (Chrome + IWER + sala sintética): entrar, colocar, menú, armería, carta, andar, salir; 0 errores.
  - `verify-all.mjs`: la versión normal sigue igual.
- **No tocado / sin probar:** el Quest 3 de verdad (fps en la oleada 10), `depth-sensing`, manos sin mando.
- **Siguiente:** que Daniel lo pruebe en el Quest Browser con el enlace de dev.

### 2026-12-10 22:30 · Claude Code
- **Hecho:** el lobo 狼 (`okami`) ya es enemigo, a petición de Daniel.
  - Caza en manada: 2 lobos desde la oleada 6, y 3 desde la 10 (`ykWaveSpawn`, `OKM`).
  - Corre hacia ti, os rodea repartidos en círculo y ataca de uno en uno.
  - Ataque: se agazapa 0,55 s con aviso 危 en línea, salta y muerde (7). La dirección se fija al agazaparse, así que te apartas de lado o haces dash.
  - Modelo con instancia propia `ZMW` en `zmodel.js` (se descarga desde la oleada 5 o en el dojo); con los modelos apagados se dibuja con palos.
  - Pose: `OKAMI.step` ganó las posturas `crouch`, `leap` y `bite`, con el mismo IK de largo fijo y polos (codo atrás, rodilla delante, corvejón atrás).
  - Al morir cae de lado y arde en ceniza (`okDie`, `OKD`): no usa el ragdoll humano.
  - Botón «狼 Lobos» en el dojo, texto en la ayuda ℹ y `STY_SM` (la kusarigama lo arrastra).
  - FTD: `02-DOCS/wiki/ftd/lobo-okami.md`.
- **Probado:**
  - Vitest 87/87, incluida la prueba de la pose con las 3 posturas nuevas (14 casos).
  - Playwright a 915×412 en el dojo: 3 lobos con modelo, se agazapan, saltan, 3 mordiscos, aviso 危 y muerte sin errores.
  - Oleada 8: la manada sale con 2 lobos.
- **No tocado:** LOD del lobo, galope, nodo del bestiario en el árbol, lobos en el Asedio y la hoja de equilibrio (los números nuevos están en `OKM`).
- **Siguiente:** que Daniel lo pruebe en Android y diga si la velocidad (6,3 m/s), el daño y la frecuencia le parecen bien.

### 2026-12-10 22:00 · Claude Code
- **Hecho:** especial de la kusarigama (CADENA), a petición de Daniel.
  - La hoz va sola al enemigo más fuerte que ves y tienes a tiro (`kusaPick`: jefe > yokai/oni > zombi; entre iguales, el de más vida; a 22 m como mucho y con línea de visión).
  - Te arrastra hasta él y, al llegar, sales despedido hacia arriba (`KUSA.upVy` 13) con una onda de 3,2 m sobre él (`kusaBurst`): 5 al objetivo y 3 a los de alrededor.
  - Si no hay nadie a la vista, funciona como antes: mantener para apuntar y soltar.
- **Probado:** en el dojo, engancha al oni, rompe su armadura (破), sube 3,9 m y mata a los zombis de alrededor; sin errores; Vitest 81/81.
- **No tocado:** combo, torbellino, recarga (5 s) y hoja de equilibrio.
- **Siguiente:** que Daniel lo pruebe en Android y diga si la altura o la onda se quedan cortas.

### 2026-12-10 21:00 · Claude Code
- **Hecho:** repaso de Hero VFX 墨 tras la prueba de Daniel en Android.
  - El círculo `henge` ahora queda plano en el suelo.
  - La muerte de jefe ya no se repite toda la oleada: los ejemplos de Effekseer generaban sin fin, y ahora el conversor lo impide.
  - Vida máxima por efecto (`VFX_LIFE`, ≤ 1,9 s), escala fija para el jefe y escala limitada en la postura.
  - Fuera los remates 危 (tapaban la zona roja), el slam y la `kusaThrow` (se repetían). El tajo cargado solo lleva efecto con carga completa.
  - Lista y criterio en `02-DOCS/wiki/ftd/hero-vfx-effekseer.md`.
- **Probado:** Vitest 81/81; Playwright a 412×915 sin efectos vivos a los 2,2 s y con el círculo plano.
- **Siguiente:** que Daniel lo vuelva a probar en Android.

### 2026-12-10 19:35 · Antigravity (Gemini)
- **Fase:** F1/F2 Game Feel (apertura dopaminérgica de cofres 箱)
- **Hecho:** Reconstruida la secuencia de apertura de cofres (`chRender`, `KGH.chGo`, CSS `#kgo .ch*`) aplicando técnicas de *Vampire Survivors* adaptadas a Sumi-e: squash-and-stretch + temblor acelerado, crescendo musical en escala pentatónica japonesa + taiko, micro-silencio de 75 ms, estallido con haz de luz y lluvia física en `<canvas>` de monedas *koban* y chispas de tinta, ruleta con desaceleración exponencial y clics por cada premio, acordes ascendentes (+ gong en jackpot Henge), sello hanko y salto rápido al tocar. Añadido `金箱 Probar cofre` en el Dojo y cofre dorado al derrotar al Ōmukade. Verificado con Vitest + `verify-chest.mjs` en móvil `412×915`.
- **No tocado:** Mapas, modelos, HUD táctil de combate, `main`.
- **Archivos:** `index.html`, `tests/e2e/verify-chest.mjs`, `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md`.
- **Siguiente:** Prueba de Daniel en Android.

### 2026-12-10 19:30 · Claude Code
- **Hecho:** capa **Hero VFX 墨** con EffekseerForWebGL 1.80.8 (MIT, en local en `engine/effekseer/`).
  - Módulo `SRVFX` (`src/engine/vfx-effekseer.js` → `engine/vfx-effekseer.js`), con carga perezosa del WASM y caché de 10 efectos `.efkefc`.
  - Los efectos salen de los ejemplos CC0 del editor de Effekseer, pasados a tinta, papel, bermellón y oro con `tools/vfx/efk_sumie.py`.
  - Se dibuja dentro del destino de `SUMIE` (gancho `afterScene`), así que respeta la profundidad y pasa por el postprocesado.
  - Tope de 4 unidades en móvil y 8 en PC. No dibuja nada con calidad 0, Destellos apagado, movimiento reducido, móvil saturado o si falla la carga.
  - Enganchado en `bpoExec`, `bpoBreak`, `kgPerfect`, el rayo de Raijin, `launchSlash`, `teleportToSword`, `slam`, `kusaThrow`, `backcut`, `kgSynFX`/Henge, `chestOpen`, los remates 危 de Ō-oni, Karura y Ōmukade, y su muerte. Detalle en `02-DOCS/wiki/ftd/hero-vfx-effekseer.md`.
- **Probado:**
  - Vitest 13/13.
  - Playwright a 412×915: los 10 efectos, sin errores de consola ni de WebGL, con y sin `SUMIE`.
  - Coste con CPU ×4: 0,05 ms sin efectos, unos 5 ms en el peor caso (8 unidades) y sin bajada de fps medible con un efecto cada 1,5 s.
  - **La escena base no llega a 50 fps con CPU ×4 en este PC** (33-54 según la carga): no es por esta capa.
- **No tocado:** las partículas del juego (sangre, ceniza, brasas, pétalos), la ventana 窓 y la silueta.
- **Siguiente:** que Daniel lo pruebe en Android y diga qué efectos quiere más grandes, más pequeños o fuera (`VFX_SCALE`, `VFX_COST`).

### 2026-12-10 18:30 · Claude Code
- **Hecho:** Daniel veía la ventana 窓 sosa y estática. Ahora se abre con muelle y un pequeño rebote ardiendo como papel (borde de brasas naranja→bermellón y chispas, `CUT.e`, se apaga en ~1 s), el borde fluye como tinta húmeda (ruido que avanza con el tiempo), aguada de papel por fuera del labio de tinta y un ensō 円相 rojo de pincel seco que gira alrededor. Todo en `CUT_GL` (shader de `sumi(…,{cut:1})`) y `cutStep`.
- **Probado:** sintaxis, Playwright con 6 fotogramas de la apertura (k 0,2 → 1,24 → 0,97 → 1), sin errores. Falta Android y fps.

### 2026-12-10 18:05 · Claude Code
- **Hecho:** a petición de Daniel, la ventana 窓 y la silueta se encienden por separado y se ajustan en Ajustes → Gráficos → «Ver al rōnin cuando algo lo tapa»: `KGFX.win`/`KGFX.sil` (interruptores) y deslizadores `KGFX.winR` (tamaño 1-3 m) y `KGFX.silA` (intensidad 20-160 %), guardados en `stickronin_fx`.
- **Probado:** Playwright a 412×915: la tarjeta aparece, los interruptores cambian y el deslizador guarda 2,40 m; prueba de la ventana sin errores. Falta Android.

### 2026-12-10 17:40 · Claude Code
- **Fase:** F1 · cámara. Daniel: cuando algo tapa al personaje, que se le siga viendo «como en Baldur's Gate»; el efecto de antes (casa entera punteada al 25 %) era pobre.
- **Hecho:** ventana 窓: `cutStep` (en `fadeOccluders`) mira con `losClear` si algo tapa pies, pecho o cabeza y abre/cierra con muelle `CUT.k`; `CUT_U` lleva el centro del rōnin en coordenadas de cámara, radio (`CUT.R` 1,75 m) y fuerza. `sumi(m,{cut:1})` añade al shader el hueco: solo fragmentos delante del rōnin (≥0,55 m) y por encima de sus pies, borde ondulado con ruido, punteado y aro de tinta. Lo llevan terrazas/suelo de la ciudad, `townMat` (casas y piezas) y piezas del bosque. Silueta: `zmodel.js` `cfg.xray` (solo `ZMP`) dibuja la malla otra vez con `depthFunc` Greater en rojo tinta con borde (`ZMP.xrayU`). `AV` y `?v=` de zmodel subidos a `20261210x`. Fuera: `townFade` ya no se llama y el bosque solo se transparenta con la cámara dentro de una pieza.
- **Probado:** sintaxis, vitest 66/66, Playwright detrás de una terraza de 4 m: sin efecto el rōnin no se ve; con la ventana se ve entero en el hueco; con solo la silueta se ve el contorno rojo. Sin errores de shader.
- **No tocado / pendiente:** fps en Android sin medir; sin silueta con el protagonista en palos ni para zombis.

### 2026-12-10 16:50 · Claude Code
- **Fase:** F1 · arreglo. Daniel: «el personaje se queda hundido en la pared y no se le ve» (colgado/trepando en los muros de la ciudad).
- **Causa:** `rockFace`/`stoneFace` dibujan bultos, ceja y talud que salen de la caja de colisión (ishigaki hasta 0,8 m abajo; ceja de roca hasta ~1,4 m) y el rōnin se pega a la caja.
- **Hecho:** `townVisual` guarda en `TOWN.skin` cuánto sale la piedra por cara (rejilla de la roca y curva del ishigaki); `townSkin(x,z,ya,yb)` da el empuje y el rōnin se dibuja apartado (`P.skx/P.skz`, suavizado 0,3 por tick; desplazamiento con `try/finally` en `draw` y en el ancla de la bufanda). Física, trepa, vault, gancho y colisiones sin tocar (commit a914351).
- **Probado:** vitest 66/66, sintaxis, Playwright colgado en una terraza de 4 m: sin el arreglo medio cuerpo dentro de la piedra, con él se ve entero (empuje 0,37 m), sin errores.
- **No tocado / pendiente:** al pie del ishigaki el dibujo puede ir ~0,9 m por fuera de la posición física; zombis trepadores no se apartan. Falta prueba en Android.

### 2026-12-10 10:30 · Claude Code
- **Fase:** F1 · game feel. Foot IK, pelvis compensada, manos en el borde al hacer parkour y aterrizaje con muelle para el protagonista (pedido de Daniel; spec y plan aprobados en `02-DOCS/wiki/sdd/specs/ronin-foot-ik.md` y `plans/ronin-foot-ik.md`).
- **Hecho:** módulo nuevo `src/engine/player-ik.js` → `engine/player-ik.js` (`SRPIK`: `feet`, `land`, `edgeOf`, `hands`), en `scripts/build-engine.mjs`. En `index.html`, al final de `targetPose`: cada pie mide `groundAt` bajo su posición real y se apoya en el escalón, la pelvis baja hacia el pie más bajo con muelle (tope 32 cm, 3,5 cm por frame), rodillas con `solveTwoBoneIK` hacia delante (0,47+0,47), pies apoyados clavados en el mundo (se sueltan con un pasito si se separan 22 cm; por encima de 4 m/s solo se fija la altura). Los ataques mandan: el peso de las piernas del ataque (`layerOf`) apaga el clavado. Al subir un escalón el tronco conserva su altura en el mundo (sin el salto de 25 cm de antes). En `poseStep` los pies y manos clavados van sin muelle y su desfase de entrada se cierra a 6 cm (pies) o 15 cm (manos) por frame. Aterrizaje: muelle de pelvis (`SRPIK.land`) proporcional a la velocidad de caída, también tras el picado, el golpe al suelo y el teletransporte de ofuda (`pikImp`). Parkour: `tryVault` guarda el borde real (`P.vault.edge`); en vault/over la mano izquierda y en climb las dos se clavan al borde con codos atrás-abajo, y el tronco se dobla desde la pelvis (largo fijo) hasta que el brazo llega. Interruptor `PIK_ON` para comparar.
- **Probado:** `npx vitest run` 66/66 (12 nuevas en `tests/unit/player-ik.test.js`), sintaxis, Playwright en la escalinata de la ciudad: pies apoyados a 7 mm (subiendo) y 2,4 cm (bajando) del suelo, pelvis sin saltos al subir (8 cm/frame frente a 25 de antes), 0 rodillas al revés, 0 codos al revés, sin errores; captura con y sin IK de pie en dos escalones (pie bajado al escalón inferior, pelvis 23 cm más baja). Coste: ~9 µs más por fotograma con CPU ×4.
- **Limitación honesta:** en vault/over el salto sube al rōnin ~1 m sobre la caja, así que la mano solo apoya 1-2 frames al despegar y en climb unos 9 frames; luego se suelta y vuelve a la animación. Para que apoye todo el salto hay que bajar la curva de altura de `updateVault`/`vaultPose` (no tocada para no cambiar el movimiento).
- **No tocado:** `editor.html`, clips BUILTIN, `wallRun`, gancho, `updateVault`, `main`. Sin botones nuevos.
- **Siguiente:** Daniel prueba en Android subiendo y bajando las escalinatas, parado en un escalón y saltando desde las terrazas. Si gusta, bajar la altura del vault para que la mano apoye más.

### 2026-12-10 07:30 · Claude Code
- **Fase:** F2 · asedio con la progresión del modo normal y Ciudad de la montaña en asedio y Cacería (pedido de Daniel: «este mapa y la progresión igual en el modo asedio y multiplayer en pvp»; eligió «Asedio = normal», la Cacería solo el mapa).
- **Hecho:** `kgReal()` en `index.html` (normal o asedio) sustituye a `!TRAIN`/`!SIEGE.on` en la progresión. El asedio abre la armería (2 armas y estilo; sin mapa, prestigio, salida ni retos) y tiene forja con piedras, armas del suelo de la forja normal (una al superar cada oleada), menas, cofres 箱, orbe, martillos, trato del oni, tienda, oro 🪙 y recursos para el árbol (se abre al acabar), bonos del árbol, bajas de armas bloqueadas y logros. Jefes del asedio: Karura, Ō-oni y Ōmukade por turnos. `spawnYokai` pasa por `mapPull`; las armas de la Cacería solo caen dentro del borde y fuera de cajas. El trato del oni también tras el Ōmukade (`hurtBoss`). Textos del ℹ (Asedio y salas) y `CLAUDE.md` al día.
- **Probado:** `npx vitest run` 54/54, sintaxis, Playwright: armería del asedio, cartas, oleada con oro por bajas, menas, arma al acabar la oleada, forja, martillo, trato del oni y tienda, oro ingresado y árbol al acabar, volver de la carta inicial a la armería; apariciones (jugador, bots, sala, 8 de Cacería) fuera de cajas y dentro del mapa; 25 armas de Cacería, 0 mal colocadas.
- **No tocado:** Cacería sigue sin Kago (solo el mapa); números de equilibrio (la hoja no cambia); prestigio y bosque fuera del asedio; `main`.
- **Siguiente:** que Daniel pruebe en Android un asedio (menú → Salas → Asedio) y una Cacería con `?bc=1` o con alguien.

### 2026-12-09 21:30 · Claude Code
- **Fase:** F2 · `f2-3` Ōmukade 大百足 v2 (aspecto y terreno).
- **Hecho:** `src/engine/worm-boss.js` reescrito: cadena Verlet 3D con rastro de la cabeza, agarre a paredes, colisión 3D sin inercia, tope de doblez lateral, `crawlHead` (trepa, rodea, no trepa vallas `edge`), patas con marco de cuerpo (suelo o pared) y patas que patalean en el aire, y renderizador nuevo (placas, quilla, pinchos, cabeza, antenas, forcípulas, patas de la cola). En `index.html`, `YK.omukade` usa `crawlHead` y se estrella contra paredes al embestir.
- **Probado:** `npm test` 54/54, `verify-procedural.mjs` en verde, Playwright en la ciudad (sube una terraza de 4 m y un bloque de 1,5 m, 0 segmentos dentro de la roca, 0 errores) y 53,8 fps en móvil simulado.
- **No tocado:** daño, vida ni ataques del jefe (solo el choque contra la pared); hoja de equilibrio sin cambios; `main`.
- **Siguiente:** que Daniel lo pruebe en Android (dojo → 大百足 Ōmukade, mejor junto a una terraza).

### 2026-12-09 17:05 · Antigravity (Gemini)
- **Fase:** F2 implementación (`f2-7` locomoción procedural + `f2-3` jefe Ōmukade 大百足)
- **Hecho:** Implementados y compilados `engine/gpu-crowd.js` (6 marchas GPU), `engine/procedural-locomotion.js` (Foot-IK + muelles + hit-react) y `engine/worm-boss.js` (jefe Ōmukade 大百足 con 18 segmentos Verlet, 36 patas IK, InstancedMesh Sumi-e, `PERIL` y `BPO` con corte de cola en `忍殺`). Integrados en `index.html` (oleada 15 y Dojo) sobre la Ciudad de la montaña de Claude Code y subido a `dev`.
- **No tocado:** Mapas ni modelos Blender, `main`.
- **Archivos:** `src/engine/gpu-crowd.js`, `src/engine/procedural-locomotion.js`, `src/engine/worm-boss.js`, `engine/*.js`, `scripts/build-engine.mjs`, `index.html`, `tests/unit/procedural-locomotion.test.js`, `tests/unit/worm-boss.test.js`, `tests/e2e/verify-procedural.mjs`, `roadmap-data.js`, `02-DOCS/wiki/gdd/roadmap.md`, `02-DOCS/wiki/gdd/handoff.md`.
- **Siguiente:** Prueba de Daniel en Android.

- **9 dic 2026 (Claude, menas):** menas incrustadas en las paredes de las terrazas, sin baliza ni marca, se acumulan entre oleadas (tope 10) y dan botín variado (piedra 45 %, tama, acero, oro o nada). Siguiente: Daniel lo prueba en Android.
- **9 dic 2026 (Claude, ciudad):** terrazas deformadas (roca con bultos y ceja irregular, ishigaki con talud y sillares), suelo con textura y losas, y 13 objetos pequeños de Blender repartidos (~400). Probado en móvil simulado: 55 fps. No tocado: lobo, combate. Siguiente: que Daniel lo mire en Android.

### 2026-12-09 09:30 · Claude Code
- **Hecho (Ciudad de la montaña):**
  - Guirnaldas solo entre casas reales que se miran (antes algunas colgaban en el aire).
  - Borde natural del mapa con valla japonesa (tablas en el pueblo, bambú en las colinas) y sin casas en la periferia.
  - Bosque y suelo oscuro fuera de la valla.
  - Cajas y carros abandonados.
  - Árboles nuevos hechos en Blender con geometry nodes.
  - Todo sale de `models/src/ciudad/blender_kit.py`. Detalle en `02-DOCS/wiki/ftd/mapa-ciudad-montana.md`.
- **Probado:**
  - Playwright con GPU: vista desde arriba, calle y borde.
  - Oleada 6 en móvil simulado (CPU ×4): 58,5 fps y 0 zombis fuera de la valla.
  - `npx vitest run`: 41 pruebas en verde.
- **No tocado:**
  - el bosque de sakura;
  - las terrazas de fuera de la valla siguen cuadradas;
  - el lobo.
- **Siguiente:** prueba de Daniel en Android.

### 2026-12-09 07:20 · Claude Code
- **Hecho (fallos que vio Daniel en Android):**
  - Guirnaldas de farolillos entre casas rehechas como pieza procedural de Blender (`models/src/ciudad/guirnalda.py` → `models/ciudad/guirnalda_45/65/90.glb`); antes eran cajas negras con cubos rojos.
  - El punto rojo del especial (`pipsHUD`) se queda lleno en cuanto se puede lanzar; antes se quedaba al 94-99 %.
- **Probado:** Playwright con GPU en 412×915: guirnaldas en la calle mayor, 29 colocadas, sin errores del juego; punto al 94 % y luego lleno con `specOK()` verdadero.
- **No tocado:** el resto de la ciudad, el bosque y el lobo.
- **Siguiente:** que Daniel lo mire en Android.

### 2026-12-09 01:30 · Claude Code
- **Hecho:** el mapa 0 pasa a ser la **Ciudad de la montaña 山の町**, de 78×78 m (antes 39×39), en una ladera como la referencia de Daniel.
  - **Zonas:**
    - pueblo abajo;
    - terraza de la torre yagura a 4 m;
    - castillo sobre ishigaki a 8 m;
    - colina de la pagoda;
    - barranco con puentes cubiertos;
    - santuario de torii;
    - 8 escalinatas.
  - **Piezas:** 20, modeladas con sculta (`models/src/ciudad/kit_gen.py` → `models/ciudad/*.glb`) y dibujadas con instancias, con tinta y transparencia por puntos.
  - **Colisiones:** van por pieza en `TOWN.KIT`.
  - **Zombis trepadores:** ahora también en la ciudad, por las rocas y las esquinas de las casas (`TOWN.cols`).
  - **Secretos 秘:** 4 (cueva, cima de la pagoda, jardín de la campana y nido de la yagura). La primera vez en cada partida dan un cofre dorado, oro y 印. Logro nuevo `secr`.
  - **Textos actualizados:** ayuda ℹ, armería y dojo.
  - **Documento:** `02-DOCS/wiki/ftd/mapa-ciudad-montana.md`.
- **Probado:**
  - `node --check` y `npx vitest run` (41 pruebas, en verde).
  - Con Playwright:
    - escaleras;
    - secretos y su cofre;
    - zombis que trepan;
    - cambio al bosque y de vuelta;
    - techo de la cueva;
    - sin errores en la consola.
  - Rendimiento en móvil simulado (CPU ×4, oleada 6): 58,5 fps, frente a 58,0 del mapa viejo.
- **No tocado:**
  - el bosque, `mapas/bosque.json` y el addon de Blender;
  - el lobo como enemigo;
  - la hoja de equilibrio (no hay números de combate nuevos).
- **Siguiente:**
  1. Daniel prueba la ciudad en Android.
  2. Trocear las instancias por zonas si en el móvil va justo.
  3. Más detalle: interiores, ropa tendida, carteles y estandartes.
  4. Meter el lobo 狼 como enemigo de la ciudad.

### 2026-12-09 00:30 · Claude Code
- **Hecho:** prueba del lobo 狼 (okami), primer animal, con **sculta** (modelador 3D por código, `npx sculta-3d`, GPL-3; no va dentro del juego). Diseño según el dibujo de Daniel: lobo facetado de papel, melena en puntas, cuerda shimenawa roja con shide y ojos rojos.
  - `models/src/okami/okami_gen.py` genera `okami.sculta` y `models/rigs/okami.json`; `sculta eval --scene --out okami_src.glb okami.sculta`; luego `prep_rig.py … models/okami.glb models/okami_rig.json 2200`.
  - Ojo con sculta: `rot` gira cada pieza sobre su propio centro (para colocar algo girado, usar `align(eje,center,valor)`), y `cone` va de la base (z=0) a la punta.
  - `models/okami-pose.js` (`OKAMI.state()`, `OKAMI.step(st,dt,vel)`): trote en diagonal con IK y polos (codo atrás, rodilla delante, corvejón atrás), largos fijos, topes, pies clavados, cabeza y cola con muelle. `tests/unit/okami-pose.test.js` lo comprueba (8 casos, verde).
  - Visto con `mkZM({cap:2})` + `load('models/okami.glb')` en Chrome: se deforma bien, sin errores.
- **No hecho:** el lobo NO está en `index.html` (falta enemigo, IA, ataque, dojo, códice, textos), ni galope, ni LOD.
- **Siguiente:** decidir con Daniel su comportamiento (manada que rodea y muerde, salto) y meterlo como yokai con `spawnYokai`.

### 2026-12-08 23:45 · Claude Code
- **Hecho:** repaso de la UI móvil del árbol v2 con la skill Impeccable (ya estaba instalada en `.claude/skills/impeccable`):
  - el detalle y el botón de volver, siempre a la vista;
  - árbol desplazable;
  - nodos con kanji en vez de emoji;
  - selector de salida y retos con nombre en la armería;
  - botones 爆 y 狂 en el dojo;
  - aviso ● en los botones «Árbol»;
  - textos viejos del árbol en el menú Info y en CLAUDE.md.
- Detalle en `02-DOCS/wiki/ftd/arbol-ronin-v2.md`.
- **No tocado:** costes, HUD de combate, `main`.

### 2026-12-08 23:15 · Claude Code
- **Hecho:** árbol del rōnin v2 a petición de Daniel («árbol MUCHO más extenso… varios tipos de logros… distintos recursos… desbloquear enemigos… empezar en la ronda 10»):
  - 60 nodos en 7 ramas, 5 recursos y 58 logros;
  - bestiario con interruptor y zombis 爆 y 狂;
  - salidas en oleada alta y retos 難.
- **Skill:** se instaló `roguelike-game-designer` (MIT) en `.claude/skills/` y se apuntó en `skills-terceros.md`. Su guía de metaprogresión llevó a que los enemigos del bestiario se puedan apagar.
- **No tocado:** editor (no hay animaciones nuevas), HUD de combate, hoja de equilibrio, `main`.
- **Siguiente:** prueba en Android y ajuste de los costes (`MTN`, `MTGROW`, `LGS`).

### 2026-12-08 22:00 · Claude Code
- **Hecho:** avisos 危 (F1-4), dificultad desde la oleada 10, cofres 箱 con objetos 道具 y transformaciones por parejas, rama 宝 Tesoro en el árbol y postura 体幹 + ejecución 忍殺 en jefes (F1-5). Petición de Daniel: «cofres de Vampire Survivors… juntar items para transformaciones» y «demasiado fácil a partir de la ronda 10».
- **No tocado:** editor (no hay animaciones nuevas), HUD táctil, hoja de equilibrio, `main`.
- **Siguiente:** prueba de Daniel en Android y ajuste de números.

### 2026-12-08 21:00 · Claude Code
- **Fase:** giro a survivor (F0) → F1
- **Construido:**
  - dash con 2 cargas tras el especial y 3 puntos de estado;
  - la esquiva perfecta devuelve una carga;
  - Modo Historia quitado del juego y del editor;
  - roadmap, GDD y handoff rehechos como survivor hack-and-slash.
- **Probado:** Playwright, `npm test` 33/33 y `npm run test:e2e` en verde.
- **No tocado:** Kago, forja, enemigos, mapas 0 y 1, multijugador.
- **Archivos:** `index.html`, `editor.html`, `roadmap-data.js`, docs del GDD, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`.

### 2026-12-08 20:15 · Claude Code
- **Fase:** Hito A
- **Construido:**
  - postura y ejecución 忍殺 de los enemigos;
  - duelista con 危 estocada y barrido;
  - lock-on ◎;
  - Callejón de Duelo (mapa 2 en código);
  - game feel por niveles;
  - gancho ofensivo con patada 蹴 y combo aéreo;
  - pose de guardia con el clip editable `katana:guard` en `editor.html`.
  - Commits en `dev`: 26ca363, 6cbdbbb, 1252813, 8b9751b y d6d8e5c.
- **Probado:** los casos de Playwright de §2, `npm test` 33/33 y `npm run test:e2e` en verde.
- **No construido / pendiente:** prueba en Android, Callejón en MAPJ y modelo de duelista.
- **No tocado:** Modo Arena, Kago, forja, modelos y addon de Blender.
- **Archivos tocados:** `index.html`, `editor.html`, `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md`, `CLAUDE.md`, worklog y decisiones.

### 2026-12-08 18:30 · Claude Code
- **Fase:** F0 → Hito A
- **Construido:**
  - Modo `STORY` dentro de `index.html`, con botón 物 Historia, sin oleadas ni Kago.
  - `engine/story-core.js` conectado: guardia 守, parry de 240 ms, bloqueo con postura, guardia rota y Mikiri.
  - Control «guard»: botón táctil, tecla L y LB del mando.
- **Probado:** Playwright (escenarios en §2), `npm test` 33/33 y `npm run test:e2e` en verde.
- **No construido / pendiente:** postura y ejecución de enemigos, 危, duelista, lock-on, animación de guardia, Callejón en `MAPJ` y prueba en Android.
- **No tocado:** mecánicas del Modo Arena, editor, modelos, Blender.
- **Archivos tocados:** `index.html`, `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md`, `CLAUDE.md`.

### 2026-12-08 00:46 · Antigravity (Gemini)
- **Fase:** F0 (corrección de rumbo y limpieza)
- **Construido / corregido:** Se eliminaron `historia.html`, `src/story/alley-runtime.js`, `engine/story-alley.js` y `tests/e2e/verify-story.mjs` tras el rechazo justificado de Daniel (era un prototipo aparte que no reutilizaba el motor real de `index.html`). Se restauró la portada de `index.html` (manteniendo solo el acceso dev a `roadmap.html`), se devolvió Hito A a `pending` y `f0-2` a `pending`, y se dejó grabada la regla obligatoria de construir `STORY` **dentro de `index.html`**.
- **No construido / pendiente:** Integración de `STORY` y `engine/story-core.js` dentro de `index.html` + todo el Hito A.
- **Archivos tocados:** `index.html`, `scripts/build-engine.mjs`, `roadmap-data.js`, `02-DOCS/wiki/gdd/handoff.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md` (y borrados `historia.html`, `src/story/alley-runtime.js`, `engine/story-alley.js`, `tests/e2e/verify-story.mjs`).

### 2026-12-07 23:55 · Antigravity (Gemini)
- **Fase:** PRE (Diseño y Dirección v2.0)
- **Construido:** GDD v2.0, Roadmap por objetivos, web `roadmap.html` + `roadmap-data.js`, protocolo multi-agente y sincronización v1.7 (`f0-1`) + métricas (`f0-4`) + librería pura `engine/story-core.js`.
