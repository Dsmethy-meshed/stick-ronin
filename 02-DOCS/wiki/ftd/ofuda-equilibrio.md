---
type: ftd
title: Equilibrio del básico de la ofuda (guardado, sin hacer)
description: Medidas del ataque básico de las doce armas y propuesta «la bandada» para la ofuda. Daniel la aparcó el 27 dic 2026; no hacer nada sin su sí.
tags: [ftd, equilibrio, ofuda, aparcado]
timestamp: 2026-12-27T12:00:00+01:00
---
# Equilibrio del básico de la ofuda

**Estado: aparcado.** Daniel (27 dic 2026): «Ponte con las monturas primero. Pero guarda esa info por si acaso en algún futuro reorganizo la ofuda». No se ha cambiado nada del juego.

## Qué preguntó
«¿Cómo crees que debería cambiar el básico de esta arma para ser algo más interesante y más equilibrada? Pues es de lejos la que más rota a nivel de balanceo está, creo yo».

## Medida (27 dic 2026, `dev` en `3fbc272`)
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

## Por qué se rompe
- En común está bien. De común a legendaria sube unas 4 veces; la katana y el mazo, unas 2,4.
- La rareza le suma daño, como a todas, y además talismanes, alcance, explosión y cadencia (`OFU` en `index.html`).
- No pide nada a cambio: persigue sola, todo estalla y pega desde 5 m.

## Propuesta: la bandada
1. Toques 1 y 2: una figura golpea a un enemigo sin estallar, vuelve y se queda volando a tu alrededor.
2. Toque 3: toda la bandada sale junta hacia donde apuntas y ahí sí estalla.
3. Si te golpean, pierdes la bandada.
4. Persecución más suave: corrige hacia delante, no busca enemigos a tu espalda.
5. La rareza da una bandada más grande: 3 en común y rara, 4 en épica, 5 en legendaria.

**Meta:** igual que ahora en común; en legendaria, unos 145 contra uno y 500 contra un grupo. Sin botones nuevos. El estilo Abe-ryū sigue siendo el de pegar sellos.

**Alternativa:** bajar solo los números en rareza alta. Se juega igual que ahora.

## Error de texto pendiente
La ayuda promete 1·1·3 → 1·1·4 → 1·2·4 → 2·2·5 talismanes y +15/30/50 % de explosión. El juego da 1·1·3 → 1·1·3 → 1·2·3 → 2·2·3 y +5/10/12 % (`OFU.n`, `OFU.boom`).
