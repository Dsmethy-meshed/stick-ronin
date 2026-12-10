---
type: ftd
title: Hero VFX 墨 con EffekseerForWebGL
timestamp: 2026-12-10T19:30:00+01:00
---

# Hero VFX 墨 (EffekseerForWebGL)

**Intención:** una capa de efectos «héroe» para los momentos grandes (忍殺, 体幹, 避, rayo de Raijin, especiales, Henge, cofres, remates 危 y muertes de jefe) en estilo Sumi-e, sin sustituir las partículas del juego (sangre, ceniza, brasas, pétalos).

## Piezas
- **Runtime en local:** `engine/effekseer/effekseer.min.js` (165 KB) + `effekseer.wasm` (1,37 MB), EffekseerForWebGL 1.80.8, MIT. Solo se descargan cuando hacen falta.
- **Módulo:** `src/engine/vfx-effekseer.js` → `engine/vfx-effekseer.js` (`window.SRVFX`, `npm run build:engine`).
  - `init` no carga nada. `warm()` (1,2 s después de `startGame`, o el primer `play`) carga el script y el WASM, y después los 10 `.efkefc`.
  - **No dibuja nada, sin errores,** si falla el WASM, si falla un `.efkefc` (solo ese efecto), con `quality===0`, en móvil saturado (media de fotograma > 1/38 s, sale por debajo de 1/48 s), con Destellos apagado (`KGFX.flash`) o con movimiento reducido del sistema.
  - **Tope de efectos a la vez:** 4 unidades en móvil y 8 en PC. `henge`, `chest`, `taikan` y `boss` cuentan por 2 (`VFX_COST`). Al llenarse se corta el más viejo.
  - **Dibujo:** `SUMIE` llama a `afterScene` justo después de pintar la escena en su `WebGLRenderTarget`, que tiene `DepthTexture`. Los efectos respetan la profundidad y pasan por el postprocesado. Se usan las matrices de la cámara de Three.js, con `setRestorationOfStatesFlag(false)` y `renderer.resetState()` después. Sin `SUMIE`, se dibujan tras `renderer.render`.
  - `tick(dt)` usa el tiempo de juego (cámara lenta incluida). En los menús usa el tiempo real, así el cofre se sigue animando.
- **Efectos:** `assets/vfx/efk/<id>/<id>.efkefc`, 10 en total, unos 340 KB con texturas. Proceden de los ejemplos CC0 del editor de Effekseer (ver `assets/vfx/efk/LICENSES.md`).
- **Tubería:** `tools/vfx/efk_sumie.py <Effekseer1.80.8Win> assets/vfx/efk [ids…]`.
  - Pasa toda mezcla a alfa.
  - Recolorea los huecos de color: los neutros y fríos van al color base; los cálidos y saturados, al acento. La paleta es tinta `#12100e`, papel `#efe9df`, bermellón `#c8102e` y oro `#c9a24a`.
  - Deja las texturas en blanco, con el alfa sacado de la luminancia y un máximo de 256 px.
  - Pone un tope de 48 partículas por nodo.
  - Compila con `Effekseer.exe -cui -in X.efkproj -o X.efkefc`. El editor (96 MB) no entra en el repo.
- **Ganchos en `index.html`** (`hvfx(id,x,y,z,o)`): `bpoExec`, `bpoBreak`, `kgPerfect`, el especial de Raijin (`case'raijin':kgBolt`), `launchSlash`, `teleportToSword`, `slam` (contundente con k > 0,6), `kusaThrow`, el `backcut`, `kgSynFX` (Henge y sinergias), `chestOpen` (dorado ×1,5), `perilStep` (al llegar al golpe de un 危 de Ō-oni, Karura u Ōmukade) y la muerte de esos tres jefes en `yokaiHit`.

## Evidencia (10 dic 2026)
- Vitest `tests/unit/vfx-effekseer.test.js`: 13/13 (presupuesto, histéresis de saturación, tope 8/4, coste por unidades, calidad 0, Destellos apagado, fallo de WASM, fallo de un `.efkefc`, id desconocido).
- Playwright (Chrome con GPU, 412×915, `SUMIE` activo): los 10 efectos cargan, sin errores de consola, `gl.getError()` = 0, y funciona también con `SUMIE` apagado.
- **Coste** (CPU ×4, calidad 1, 20 zombis):
  - `tick` + `draw` cuestan 2,4-7 ms por fotograma con un efecto lanzándose cada 0,4 s, y unos 5 ms con 8 unidades llenas. Sin efectos, 0,05 ms.
  - Con un efecto cada 1,5 s, los fps con efectos (38-41) no bajan respecto a sin ellos (33-37).
- **Ojo:** en ese momento la escena base ya iba por debajo de 50 fps con CPU ×4 (33-54 fps según la carga del equipo). Los 50 fps no dependen de esta capa. Además, en calidad 0 (la automática baja ahí) no se dibuja ningún efecto.

## Pendiente
- Prueba en el Android de Daniel: legibilidad, tamaño y si algún efecto molesta.
- Afinar escala y tiempo por efecto (`VFX_SCALE`). Algunos tardan en aparecer: `chest` y `boss` llegan a su máximo hacia los 0,5-1 s.
- Efectos de tinta hechos a medida en el editor de Effekseer si Daniel quiere más personalidad que la de los ejemplos recoloreados.
