---
estado: approved (Kama y Ofuda construidas; faltan 10)
fecha: 2026-11-30
---

# Estilos 流: que cada uno sea una versión distinta y mejor del arma

## Qué pide Daniel
Que los estilos hagan algo de verdad: que cambien un poco el combo y la forma de jugar, no solo un efecto pequeño. Y que el nivel mejore algo.

## Estado actual (leído en el código, 30 nov 2026)
- El nivel no cambia nada en Te, Heki, Kusari-gama y Abe-ryū. En los otros 8 sí.
- Ningún estilo cambia el orden del combo.

## Reglas comunes
1. Nv 1: combo y mecánica nuevos. Nv 2 y 4: +10 % de daño con el estilo cada uno. Nv 3: mejora la mecánica. Nv 5: remate propio.
2. Kihon no cambia. Se conservan los desbloqueos, las bajas y el nivel que ya tienes.
3. Todo golpe nuevo o recombinado tiene su hueco en el editor (`arma:tecla`), partiendo de una animación que ya existe.
4. Solo partida normal y dojo, como ahora.

## Las 12 versiones
| Arma · estilo | Combo nuevo | Mecánica nueva | Nv 3 | Nv 5 |
|---|---|---|---|---|
| Kama · Kusari-gama | **+20 % de alcance** en todo el estilo. tajo, tajo, **lanza una hoz con cadena y arrastra**, giro | Los arrastrados quedan **de espaldas** unos segundos: activan el crítico ×3. El cargado también arrastra | Alcanza más y arrastra yokai pequeños | La hoz engancha a 3 a la vez |
| Ofuda · Abe-ryū | 1, 1, 3 y un 4.º toque: **sello de estrella** en el suelo | Los talismanes **se quedan pegados**; el cargado los detona todos a la vez (y repite su estallido 3 veces). Solos explotan a los 4 s | Más daño por cada sello acumulado | La estrella aguanta y frena a los que la pisan |
| Katana · Muramasa | 4 golpes: frontal, lateral, frontal, giro | Las bajas llenan **Sed**; llena, el giro lanza un corte de sangre. Sigue +daño y −vida | Cada golpe del corte cura | Desenvaine encadenable 3 veces si mata |
| Kanabō · Oni-no-te | 3 golpes: el 3.º es un mazazo vertical | Cargado de **2 niveles**; el 2.º suelta 3 ondas. Los enemigos salen volando y derriban | Cargas andando más rápido | Los que salen volando explotan |
| Naginata · Tomoe | 4 golpes con **doble giro** final | Cada giro deja remolino; el cargado girando te deja correr | Remolinos más grandes | El remolino te sigue |
| Tekkō · Te | 6 golpes cada vez más rápidos y uppercut | Tras el uppercut puedes **saltar tras él** y seguir el combo en el aire. El 5.º hace ×3 | El 5.º aturde en área | El remate aéreo lo estrella contra el suelo con onda |
| Nitō · Niten | 5 golpes con corte en cruz | Un **doble de tu segunda espada** golpea a otro enemigo cercano | El modo demonio dura más | Salen 2 dobles |
| Ōdachi · Nodachi | Los mismos 3, y si **esperas** antes del 3.º sale más fuerte | Cargado de 2 niveles, más largo | El golpe esperado lanza una ola | El tajo cargado parte la armadura |
| Kusarigama · Gyokko | 4.º golpe: tirón que junta | Te mueves durante el torbellino; el gancho rebota | Rebota en 4 | El torbellino arrastra |
| Yumi · Heki | 1 flecha potente que atraviesa en vez de 3 | **Tiro perfecto:** soltar justo al brillar hace ×3. Sin teledirigidas | Ventana más amplia | El tiro perfecto atraviesa todo |
| Tanegashima · Teppō-tai | Cada 3.er disparo es una **salva** con 2 tiradores | Ya no dependen solo del especial | Duran más | 4 tiradores |
| Shuriken · Fūma | Gigante que vuelve | Pulsa otra vez para **dejarlo girando** en el sitio | Gira más tiempo | Mantener: orbita a tu alrededor |

## Orden propuesto
1. Kama y Ofuda (las que Daniel está usando). Las prueba y ajusta.
2. Las 10 restantes, en grupos de 3 o 4.

## Fuera de alcance
Estilos nuevos, cambiar cómo se desbloquean y modelos 3D nuevos.

## Aprobación
Daniel aprobó el diseño y que se empezara por Kama y Ofuda («Sí, sigue», 30 nov 2026). Las otras 10: «Sí, sigue» (30 nov 2026), construidas.

## Construido y probado: Kama y Ofuda (30 nov 2026)
- [x] Combos, niveles, textos, dojo (estilo y nivel a elegir) y armería con las mejoras. **Prueba:** `sty.js` 48 de 48, dos veces.
- [x] Regla 3: la hoz tiene hueco en el editor (`kama:ck`, `GEN_V` g9) y con una animación propia sigue lanzándose. El 4.º toque de la ofuda es un toque sin animación, como los demás disparos.
- [x] Daño por segundo contra quietos en la oleada 5 (mediana de 5; 1 / 5 enemigos): kama Kihon 49 / 253, Kusari-gama nv 1 119 / 239, nv 3 147 / 263, nv 5 160 / 450. Ofuda Kihon 59 / 112, Abe-ryū nv 1 64 / 189, nv 3 77 / 243, nv 5 94 / 313.
- Cambios respecto al diseño: de espaldas dura 0,6 s y no «unos segundos» (con 2,2 s casi todo era crítico); detonar con el cargado da +25 %.
- [ ] Sin jugar en partidas reales ni en el móvil.

## Construido y probado: los otros 10 (30 nov 2026)
- [x] Combos (también machacando), niveles, textos y mecánicas. **Prueba:** `sty2.js` 68 de 68; `sty.js` 48 de 48; regresiones `hard` 39, `meta` 45, `auto` 44, `forest` 35, `freeze` 15, `ed_test` 34, todas bien.
- [x] Editor: hueco `maza:m3` con su clip de referencia (`GEN_V` g10). El resto de golpes son animaciones que ya existían. No son editables: el combo aéreo del Te (pose propia, como el AGARRE) y los disparos.
- [x] Daño por segundo frente a Kihon (oleada 5, quietos, 1 / 5 enemigos, sin contar el empujón del kanabō): Muramasa ×1,38 / ×1,47 (nv 5 ×1,66 / ×1,76, con −20 de vida); Oni-no-te ×0,87 / ×1,16 (nv 5 ×1,13 / ×1,86) más los choques; Tomoe ×1,18 / ×1,10; Te ×1,55 / ×1,29; Niten ×1,20 / ×1,36 (nv 5 ×1,45 / ×1,87); Nodachi ×1,00 / ×1,06; Gyokko ×1,00 / ×1,00; Heki ×1,05 (sin cargado); Teppō-tai ×1,31 / ×1,20 (nv 5 ×1,86 / ×1,63); Fūma ×1,48 / ×1,67.
- Cambios respecto al diseño: tiro perfecto ×2 (no ×3); esperar antes del 3.º ×1,7; Muramasa +40 % (antes +60 %) porque ahora además sube con el nivel; Niten nv 3 da más alcance al modo demonio, que no tiene duración; el escalado antiguo por nivel se sustituye por +10 % en nv 2 y 4.
- Fallos antiguos arreglados: el shuriken gigante moría al tocar al primer enemigo, los tiradores no se dibujaban, el clip de referencia del golpe cargado repetía la onda.
- [ ] Sin jugar en partidas reales ni en el móvil.
