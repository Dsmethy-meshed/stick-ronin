---
type: ftd
title: Sombrero de paja, hombros nuevos y tinta de verdad
description: El rōnin lleva un sombrero de paja grande que cede y choca, hombros con músculo, y la tinta deja de parecer dibujo plano por tonos.
tags: [ftd, ronin, sombrero, malla, tinta, shader]
timestamp: 2026-12-31T06:00:00+01:00
author: Slendymax
branch: dev
status: done
---
# Sombrero de paja, hombros nuevos y tinta de verdad

## Intención
Daniel, 31 dic 2026, mirando la portada de los vídeos:
- La tinta «se mete volviendo un poco ilegible lo que está pasando, poniéndose por encima de la mano».
- «Un shader que se sienta mucho más tinta y no tanto cel shading», también en el juego.
- «Las deformaciones de los hombros están fatal y la cara está muy rara, ponle un gorro típico japonés de paja», «pónselo en el juego también y súbelo a main».
- «El gorro está mal colocado, defórmale la cabeza para que le quepa bien y hazlo más grande, estilo algunos gorros de paja del Ghost of Tsushima». «Que no se le vea la cara casi en la portada».

## Alcance
- **Entra:** sombrero (`SRKASA`), hombros de `models/ronin.glb`, aguada y línea (`models/inkstyle.js`, `models/zmodel.js`, `src/engine/sumie-post.js`, `sumi()` en `index.html`), contorno de las armas, editor y portada.
- **No entra:** daño, ritmo, mandos ni dificultad. Con cuernos, orejas o máscara de una transformación no hay sombrero. El filo de un arma levantada sí puede cruzar la paja.

## Cómo funciona
- **Sombrero** (`src/engine/kasa.js`): cono de 67 cm calado hasta las cejas, con manojos de paja de tono distinto y puntas sueltas. Va pegado al hueso de la cabeza con la matriz de `ZMP.data`. Dos llamadas de dibujo para todos.
  - `fit` y `wear`: el pelo y la coronilla que no caben se aplastan contra la paja. Sin sombrero, la cabeza vuelve a su forma.
  - `arms` y `lift` (y lo mismo en el shader, `YIELD`): el ala se levanta sobre los brazos en vez de dejarlos salir.
  - `under`: la bufanda choca con el ala (`SRSCARF.push`, campo `hat`).
  - La cara queda en sombra (`ZMP.hatU`). Interruptor «Sombrero de paja» en Ajustes (`KGFX.hat`).
- **Hombros** (`models/tools/hombros.py`): deltoides, trapecio, pecho y bíceps añadidos a la malla sin músculo. Para rehacerlos hay que partir de esa malla, no de la actual.
- **Tinta** (grupo «Aguada» de `INKS.DEF`): `turb` tuerce el borde de la sombra, `wet` lo deja mojado, `pool` acumula pigmento en el borde, `hair` lo peina y `gran` es el grano del papel. A cero sale el corte de antes.
  - La línea engorda, adelgaza y se corta (`wVar`, `wDry`), y va hundida (`wBack`) para no pintar sobre lo que tiene pegado delante, como la mano.
  - `INKS.u.q`: 2 todo, 1 sin grano (calidad media y gafas), 0 sin textura (calidad mínima).

## Lista
- [x] Sombrero, hombros, tinta y línea en el juego y el editor.
- [x] Prueba unitaria `tests/unit/kasa.test.js` y prueba en el juego `tests/e2e/verify-sombrero.mjs`.
- [x] Batería completa de pruebas en navegador.
- [x] Publicado en `main` (v1.13, `b475458`): la web oficial da `1.13`, arranca sin errores, no falta ningún archivo y el sombrero está puesto.

## Evidencia
- `verify-sombrero`: 13 de 13. En 487 imágenes de seis armas, 0 cruces de brazo y 0 puntos de bufanda sobre el ala.
- Coste (412×915, 40 zombis, RTX 3060 portátil, milisegundos por imagen, media de dos pasadas por turnos), antes → ahora: media con niebla 9,7 → 10,3; media con papel 4,9 → 5,2; alta con niebla 5,4 → 5,1; alta con papel 4,3 → 4,3; mínima 4,4 → 4,5.
- Unitarias: 746 de 746. `npm audit`: 0 avisos.
- Navegador: las 47 pruebas `verify-*` pasan, más `verify-xr` con gafas simuladas. Con tres a la vez, `niebla`, `ciudad` y `editor-pantalla` agotaron la espera al cargar; solas, pasan. `niebla` falló una vez en los ojos del oni y pasó al repetirla, igual que con la versión de antes.

## Sin probar
- Android y gafas de verdad.
- Revisión por otros agentes (`rsc risk` pide 3 por tocar `CLAUDE.md`): no ejecutada.

## Volver atrás
`git revert` de este cambio. Sin tocar código: el sombrero se apaga en Ajustes (`KGFX.hat`) y la aguada, poniendo a 0 el grupo «Aguada» de `INKS.DEF`.

## Fuentes
- Tinta: [Forgotten Colors, sumi-e en 3D](https://bentobaux.github.io/posts/forgotten-colors-capturing-sumi-e-in-3d), [Ōkami y el sumi-e](https://80.lv/articles/how-okami-style-traditional-sumi-e-art-brings-this-action-rpg-to-life), [tesis del Trinity College](https://publications.scss.tcd.ie/theses/diss/2020/TCD-SCSS-DISSERTATION-2020-056.pdf), [Living Ink](https://www.drue.net/living-ink).
- Sombrero: [kasa](https://en.wikipedia.org/wiki/Kasa_(hat)).

## Siguiente
Que Daniel lo vea en su móvil y diga si prefiere jugar con sombrero o sin él. Hallazgo aparte, sin arreglar: al cargar la katana, el puño izquierdo no agarra la funda (queda a unos 9 cm).
