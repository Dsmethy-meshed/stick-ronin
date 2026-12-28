---
type: ftd
title: Salas online — datos móviles, modos, mapas y Asedio a medida
description: Cómo se conectan las salas con datos móviles, qué se puede elegir en cada modo y cómo va el Asedio entre amigos.
tags: [ftd, online, salas, asedio, red]
timestamp: 2026-12-29T01:30:00+01:00
topic: ftd
---

# Salas online

## Intención
Daniel (28 dic 2026): «arregles el online», Asedio con dificultad y de 1 a 4 jugadores, 1 contra 1 y todos contra todos eligiendo mapa. Tiene que funcionar entre dos móviles con datos.

## Cómo va
- **Conexión** (`src/engine/net-link.js`, `SRNET`): dos caminos a la vez. Directo (WebRTC, el más rápido, con la misma wifi o la zona wifi de un móvil) y relevo por servidores MQTT públicos, que sale con cualquier red que abra páginas (HiveMQ y, de reserva, Mosquitto; si se entra por la reserva, vuelve al primero en cuanto conteste). El relevo puede perder mensajes: los que importan van numerados, se confirman y se repiten hasta que llegan (`reliable`). Lo que pasa por el relevo (posiciones y nombre) va cifrado con una clave sacada del código de la sala.
- **Reglas** (`src/engine/sala.js`, `SRSALA`): modos, dificultades, cuánta carga lleva el Asedio y dónde aparece cada uno. Puro, sin dibujo.
- **Sala** (`mpLobby`): el anfitrión elige modo y mapa y los demás lo ven. Cada nombre enseña ⚡ directo o 📡 relevo y los milisegundos de ida y vuelta (`mpMs`, mensajes `pi`/`po` cada 2 s).
- **1 contra 1:** a 5 bajas o 4 minutos; tras cada baja, los dos a su sitio. **Todos contra todos:** a 10 bajas o 5 minutos. Los cinco mapas, abiertos para todos.
- **Asedio** (`mpSolo` sin conexión, «Asedio juntos» en la sala): mapa (los que tenga abiertos el anfitrión), 4 dificultades y de 1 a 4 jugadores. Los huecos los llenan aliados 🤖.

## Jugar cerca (29 dic 2026, aprobado por Daniel)
- **Para qué:** dos móviles juntos, uno conectado a la zona wifi del otro. Los datos no salen a internet.
- **Cómo:** botón «📶 Jugar cerca» en la sala, solo si hay alguien más. Lo toca uno, mejor quien comparte la wifi. Los móviles se presentan por el camino que ya tengan (mensaje `nr`) y abren un canal directo (`SRNET.nearLink`, sin servidores: o es la misma red o no sale).
- **Micrófono:** el navegador esconde la dirección del móvil en la wifi si no hay ese permiso. No se graba ni se envía sonido, y se apaga al conectar o al rendirse (12 s). Al otro no se le pide.
- **Si se alejan:** a los 2,5 s sin verse se vuelve solo a internet. Un mensaje rezagado del relevo ya no quita el camino rápido.
- **Lo que no se sabe:** si funciona entre los móviles de Daniel y su amigo. En el PC, con dos pestañas, baja de 247 ms por el relevo simulado a 3.

## Asedio entre amigos (bloque «ASEDIO ENTRE AMIGOS» de `index.html`, `SG`, `sg*`)
- **Manda el anfitrión:** en su móvil viven los enemigos, los aliados, las oleadas y quién levanta a quién. Los demás son `SIEGE.cl`.
- **Enemigos:** una ficha con lo fijo (`zn`) y una foto unas 8 veces por segundo (`zs`) con sitio, giro y lo que cambia. Cada foto vale sola; si falta una ficha, se pide (`zq`). En el invitado un enemigo no existe hasta la primera foto que dice dónde está.
- **Peligros** (`ze`): flechas, rocas, plumas, avisos rojos y golpes de jefe viajan al nacer; cada móvil los mueve y mira si le dan a él.
- **Golpes del invitado:** se ven al instante. Se manda la vida quitada (`zh`, cuentas en `SRSALA.ledger`) y el anfitrión la descuenta.
- **Bajas** (`zd`): cuentan para todos; cada uno saca su botín, sus cartas y su forja. La oleada espera a que acaben todos, como mucho 90 s (`zr`).
- **Diferencias con el de siempre:** sin arañas ni Ōmukade; los jefes son Karura y Ō-oni. El agarre a un amigo es un golpe que lo lanza. No se entra en una partida empezada. Si el anfitrión se va, se acaba; si se va otro, sigue.
- **Coste:** 0,3 ms por paso en cada móvil y unos 23 KB/s de subida del anfitrión con 40 enemigos, medido en el PC.
- **Un campo nuevo de enemigo** que cambie en combate y se vea va en `DYN` (`src/engine/sala.js`). **Un peligro del mapa que mate enemigos** no actúa en el invitado (`if(SIEGE.cl)return`), o contaría dos veces.
- **Islas:** un aliado o un caído nunca se queda sobre el vacío (`cerLand`); antes, tras un golpe de Karura, pasaban ahí varios segundos.
- **Caminos:** cada jugador tiene el suyo (`PHYS.navSlot`). Antes había uno para todos: se rehacía en cada paso y llevaba al enemigo hacia el jugador equivocado.

## Con mala red (28 dic 2026, tras la primera prueba con dos móviles)
- **Daniel, como invitado:** «muchísimo lag y poca consistencia», «los enemigos volaban constantemente y nunca les hacia daño directamente», «no veia las transformaciones de mi compañero».
- **Causa de los vuelos:** el invitado calculaba la velocidad de cada enemigo con la hora de llegada de las fotos. Con datos móviles llegan juntas, y salían velocidades enormes.
- **Ahora las fotos llevan la hora del anfitrión** (`zs`, `zd` y `zp` con `n`) y pasan a su ritmo (`SRSALA.reel`, `sgDo`): cada enemigo va siempre entre dos fotos de verdad. Se ven unas décimas más tarde, y más tarde cuanto peor sea la red.
- **Lo que golpeas es tuyo un momento** (`nt.hd`): el aturdimiento y el empujón se calculan en tu móvil al instante, y la foto no los pisa hasta que el anfitrión ha contado el golpe. En el anfitrión, el enemigo golpeado va a su sitio en 0,12 s, sin saltar (`e.gl`).
- **Golpes que recibes:** si en tu móvil ese zombi está a más de 2,6 m, no te ha dado.
- **Transformaciones:** la postura lleva `hg` (cuáles) y `fu` (fusiones), y `mpBody` las pinta con `hgDrawOn`, la misma función que las tuyas. El arma del compañero lleva su rareza, su afilado y su despertar (`wpDress`).

## Ver lo que hace el compañero (bloque MFX de `index.html`)
- **Daniel (28 dic 2026):** «yo no veo sus vfx ni sus ataques ni a los bichos que mata es muy inconsistente visualmente».
- **Qué viaja:** con cada postura (`s`) van el aspecto del arma, la estela, los golpes, los disparos, las zonas y los sonidos de ese momento (`mfxPack`). Por relevo, cada mensaje repite lo del anterior por si se pierde.
- **Cómo se ve:** cada móvil lo reproduce con un reloj parejo (`SRSALA.clock`), que se acelera o frena un poco en vez de dar saltos. Solo es dibujo: no quita vida.
- **El compañero** sale con el modelo del rōnin, con la bufanda y el aro de su color (`mpBody`).
- **Bajas:** lo que mata otro cae a la vista, con su sangre y su sonido. Las bajas del último 1,2 s van también en la foto (`SG.dd`) y los golpes sin confirmar se repiten sin contar dos veces.
- **Coste:** el invitado sube unos 5 KB/s quieto y 17 peleando con katana legendaria; el anfitrión, 11 y 15. Medido en el PC.

## Tareas
- [x] T1 Conectar con datos móviles. Prueba: `REAL=1 node tests/e2e/verify-salas.mjs`, 30 de 30 mensajes por el relevo público, ida y vuelta mediana 178 ms y peor 760, medido desde el PC.
- [x] T2 Volver solo tras un corte de cobertura. Prueba: `verify-salas.mjs`.
- [x] T3 1 contra 1 y todos contra todos en los cinco mapas. Prueba: `verify-salas.mjs`.
- [x] T4 Ver al rival: `hbDraw` llamaba a `kgVfxArcs`, que ya no existe, y el dibujo fallaba en cada fotograma. Prueba: `verify-salas.mjs` sin errores.
- [x] T5 Asedio con mapa, dificultad y 1-4 jugadores. Prueba: `node tests/e2e/verify-asedio.mjs`.
- [x] T6 Milisegundos y camino en la sala. Prueba: `verify-salas.mjs`.
- [x] T7 Asedio entre amigos. Prueba: `node tests/e2e/verify-asedio-amigos.mjs` (dos móviles; `MAP=0-4`) y `node tests/e2e/verify-asedio-partida.mjs` (tres móviles jugando hasta la oleada 3, mismas bajas en los tres; también con `REAL=1`, por el relevo público).
- [x] T9 Ver ataques, efectos, disparos y bajas del compañero. Prueba: `node tests/e2e/verify-companero.mjs`, también con 25 % de mensajes perdidos y, `duelo` y `bajas`, por el relevo público (`REAL=1`).
- [x] T10 Relevo que no pierde lo importante. EMQX, la reserva de antes, perdía 8 de cada 10 mensajes; HiveMQ y Mosquitto, ninguno (28 dic 2026, desde el PC, 82 y 93 ms). Prueba: `tests/unit/net-link.test.js`.
- [x] T11 Enemigos sin vuelos y golpes que cuentan con mala red. Prueba: `node tests/e2e/verify-red-mala.mjs` (retraso, tirones, 4 % de pérdidas y 30 imágenes por segundo; `MAP=0-4`, `HPX=` vida). El código anterior la suspende.
- [x] T12 Ver las transformaciones, la fusión y el arma mejorada del compañero. Prueba: `PART=formas node tests/e2e/verify-companero.mjs`.
- [x] T13 Jugar cerca. Prueba: `node tests/e2e/verify-cerca.mjs` (dos pestañas en el mismo equipo y micrófono simulado).
- [ ] T8 Probar con dos móviles de verdad (datos y zona wifi). Primera prueba, 28 dic 2026: injugable para el invitado (T11 y T12). Falta repetirla, también con «Jugar cerca».

## Siguiente
T8, con Daniel y un amigo.
