---
type: worklog
title: La bandada de la ofuda
timestamp: 2026-12-27T13:15:00+01:00
---
# 27 dic 2026 · La bandada de la ofuda

- Que el talismán vuelva da la distancia gratis: de cerca lo recuperas antes y pegas más, sin ningún número extra.
- Con seguimiento flojo, el abanico de antes fallaba contra uno solo. Por eso cada talismán apunta a su enemigo al salir y solo se separan los que repiten.
- Cuando no quedan, el toque se guarda lo que falta para el siguiente (`ofuWait`). Sin eso, el botón parecía roto.
- La tarjeta del arma guarda aparte el daño por disparo (`CDV`): al cambiar el daño de un disparo hay que cambiarlo también ahí. Lo pilló `c2-visual.test.js`.
- Contar básicos y no talismanes al montar: el combo termina soltándolos todos, y contar talismanes te bajaba en el segundo toque.
- La tarjeta del arma del suelo leía la tabla vieja y rompía el juego al pisar una ofuda Rara o mejor. Solo lo vio `verify-ciudad.mjs`, la prueba larga. Ahora la forja y la tarjeta usan el mismo texto (`ofuTx`) y `verify-bandada.mjs` abre las cuatro tarjetas.
