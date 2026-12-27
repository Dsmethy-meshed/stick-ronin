---
type: ftd
title: La bandada, el básico de la ofuda
description: Los talismanes giran a tu alrededor, el básico los lanza y el que acierta vuelve. La rareza da más talismanes, más seguimiento y más básicos montado. Números, medidas y pruebas.
tags: [ftd, equilibrio, ofuda]
timestamp: 2026-12-27T13:15:00+01:00
---
# La bandada: el básico de la ofuda

## Intención (Daniel, 27 dic 2026)
«Tener 3 talismanes que van volando a tu alrededor y los básicos los lanzan y vuelven o se regeneran […] en común el arma persigue pero muy poco, digamos que casi tienes que apuntarles, y la mejora del arma te da más talismanes y más seguimiento, es más fácil de usar aparte». Y después: «Cuanto mejor es la rareza del arma, más talismanes te deja antes de desmontarte».

## Reglas (`OFU`, `CRN`)
| | Común | Rara | Épica | Legendaria |
|---|---|---|---|---|
| Talismanes a tu alrededor | 3 | 4 | 5 | 6 |
| Seguimiento en vuelo | casi nada | poco | mucho | mucho, y busca otro si el suyo muere |
| Corriendo, a quién elige | 29° a cada lado | 57° | 92° | cualquiera |
| Básicos montado antes de bajarte | 3 | 4 | 5 | 6 |

- Toques 1 y 2: uno. Toque 3: todos los que te queden, repartidos entre los enemigos.
- El que acierta vuelve volando (22 m/s): cuanto más cerca peleas, antes lo tienes. El que falla o choca se quema y sale otro a los 1,1 s.
- Sin ninguno, el toque se guarda y sale en cuanto haya.
- Parado, sin tocar el joystick, siempre van al más cercano: no hay que apuntar.
- Desde el cuarto de un mismo toque pegan un 25 %.
- El afilado sube el daño, como en todas las armas. Ya no da talismanes, alcance, explosión ni cadencia; la rareza tampoco.
- Al montar tienes la bandada entera. Los segundos de vuelo no cambian (2, 3, 4,5 y 8).
- Abe-ryū: 1 · 1 · todos · estrella. «Más talismanes» suma 2 al tercer toque, fuera de la bandada.

## Medida
Daño por segundo del básico, blancos quietos a 5 m, 12 s, sin bendiciones (`node tools/equilibrio/basicos.mjs ofuda`; con `rarezas`, las cuatro a 3, 5 y 9 m).

| | Común, uno | Común, grupo de 8 | Legendaria Letal, uno | Legendaria Letal, grupo |
|---|---|---|---|---|
| Antes | 60 | 211 | 230 | 1005 |
| **Ahora** | 55 | 207 | 176 | 629 |
| Katana | 69 | 327 | 166 | 788 |

Sin afilar, contra uno a 3 / 5 / 9 m: Común 63/55/51, Rara 84/77/75, Épica 111/102/102, Legendaria 143/130/127. Con blancos quietos no se ve lo que falla la común contra los que corren.

## Tareas
- [x] Giran, salen, vuelven o se queman; toque guardado; reparto; seguimiento por rareza. `tests/e2e/verify-bandada.mjs` (falló antes de programarlo).
- [x] Básicos montado por rareza. `tests/e2e/verify-dedos.mjs`.
- [x] Dibujo: los que te quedan se ven girar con la figura de su dios; los de otro jugador de la sala, también (`ob`). El dibujo no toca la partida: `verify-talismanes.mjs`.
- [x] Forja y tarjeta del arma del suelo (número y barra de «Persigue», `ofuTx`), ayuda del arma, códice y hoja de equilibrio.
- [x] Pruebas (27 dic 2026): 538 unitarias, 35 de navegador, ciudad, Mesa AR y editor. `verify-puerto` falló una vez por un zombi atascado que ya se atascaba antes (1 de 10 con la versión anterior). Fluidez simulando un móvil: 43 fps antes y ahora.
- [ ] Móvil Android, gafas de verdad y una sala con otra persona.

## Dónde está
`index.html`: `bdStep` (estado, `P.ofB`), `bdDraw`, `ofuNext`, `ofuWait`, `ofuPicks`, `ofuHome`, `shootTap`, `ofuNet`/`ofuPeer`; `CRN.n` y `craneN` para la montura.

## Estudio de partida (27 dic 2026, por la mañana)

Daniel (27 dic 2026): «Ponte con las monturas primero. Pero guarda esa info por si acaso en algún futuro reorganizo la ofuda».

### Qué preguntó
«¿Cómo crees que debería cambiar el básico de esta arma para ser algo más interesante y más equilibrada? Pues es de lejos la que más rota a nivel de balanceo está, creo yo».

### Medida (27 dic 2026, `dev` en `3fbc272`)
Daño por segundo del básico en números de pantalla, durante 12 s. Los blancos están quietos y no mueren, sin bendiciones. Las armas de cerca, a 1,4 m; las de disparo, a 5 m. Se repite con `node tools/equilibrio/basicos.mjs ofuda,katana,maza`; el del grupo varía hasta un 20 % de una vez a otra.

| Arma | Común, uno | Común, grupo de 8 | Legendaria Letal, uno | Legendaria Letal, grupo |
|---|---|---|---|---|
| **Ofuda** | 60 | 211 | **230** | **1005** |
| Katana | 69 | 327 | 166 | 788 |
| Mazo | 64 | 288 | 158 | 790 |
| Nitō | 90 | 190 | 214 | 447 |
| Ōdachi | 33 | 238 | 80 | 614 |
| Naginata | 23 | 261 | 54 | 591 |
| Kusarigama | 35 | 380 | 82 | 898 |
| Kama | 49 | 98 | 58 | 173 |
| Tekkō | 39 | 35 | 93 | 108 |
| Yumi | 154 | 306 | 358 | 717 |
| Tanegashima | 52 | 247 | 115 | 571 |
| Shuriken | 29 | 29 | 59 | 59 |

- Yumi y shuriken: la prueba machaca o mantiene el botón, y puede no reflejar cómo se juegan. No sacar conclusiones de ellas sin mirarlas aparte.
- No mide moverse, esquivar, morir ni bendiciones. La prueba de hordas salió mal y se descartó.

### Por qué se rompía
- En común está bien. De común a legendaria sube unas 4 veces; la katana y el mazo, unas 2,4.
- La rareza le suma daño, como a todas, y además talismanes, alcance, explosión y cadencia (`OFU` en `index.html`).
- No pide nada a cambio: persigue sola, todo estalla y pega desde 5 m.

### Primera propuesta (cambiada por Daniel)
1. Toques 1 y 2: una figura golpea a un enemigo sin estallar, vuelve y se queda volando a tu alrededor.
2. Toque 3: toda la bandada sale junta hacia donde apuntas y ahí sí estalla.
3. Si te golpean, pierdes la bandada.
4. Persecución más suave: corrige hacia delante, no busca enemigos a tu espalda.
5. La rareza da una bandada más grande: 3 en común y rara, 4 en épica, 5 en legendaria.

**Meta:** igual que ahora en común; en legendaria, unos 145 contra uno y 500 contra un grupo. Sin botones nuevos. El estilo Abe-ryū sigue siendo el de pegar sellos.

**Alternativa:** bajar solo los números en rareza alta. Se juega igual que ahora.
