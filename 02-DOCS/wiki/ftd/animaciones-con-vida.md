---
type: ftd
title: Animaciones con vida (R2)
description: Recibir golpes con postura propia y estela de espada curva; quedan ataques exagerados, cámara y golpes con niveles.
tags: [animacion, protagonista, estela, r2]
timestamp: 2026-12-24T17:30:00+01:00
---

# Animaciones con vida

**Lo pidió Daniel (24 dic 2026):** «Sí, empieza», tras cerrar la fase del editor. Puerta de la fase: que diga que pegar, moverse y recibir golpes ya no es soso.

## r2-1 · Recibir un golpe
- **Qué pasaba:** la postura era exactamente la del salto (0 cm de diferencia, medido).
- **Ahora:** postura calculada (`SRANIM.hurtPose`), porque entre las animaciones de Mixamo de Daniel no hay ninguna de golpe.
  - **Leve:** el tronco se vence hacia donde te empujan.
  - **Fuerte** (12 % de la vida máxima o más): la cadera sale despedida; tronco, brazos y piernas se quedan atrás.
  - Vale para cualquier dirección. Si sigues corriendo, las piernas corren.
- **Control:** igual que antes. Atacar funciona desde el primer fotograma, y actuar corta la postura en 0,07 s.
- **Duración:** mientras vuelas por el golpe, y 0,16 s (leve) o 0,26 s (fuerte) para volver al pisar.
- **No cambia:** daño, empujón, invulnerabilidad ni el salto que da el golpe.
- **Si en el editor has hecho tu propio «Golpe recibido», manda el tuyo.** Un hueco nuevo empieza en la postura del juego.

## r2-5 · Estela de espada curva
- **Qué pasaba:** un punto por fotograma; la hoja saltaba hasta 79° de uno al siguiente.
- **Ahora:** `SRKF.trailFrames` parte el recorrido solo donde hace falta: menos de 5° por punto. Si te mueves, también reparte tu avance.
- **El dibujo del pincel** avanza con el giro de la hoja (`SRKF.trailU`), no con el número de puntos. Si no, salía a motitas.
- **Mismo cálculo en el editor**, quieto y corriendo. Además, el editor enseña ya la estela de las animaciones sin efecto «Estela», como hace el juego.
- **No cambia:** a quién dan los golpes (`kfHits` sigue mirando los mismos momentos).

## Comprobado (PC)
- [x] `verify-ronin-golpe.mjs`: 4 direcciones × 2 fuerzas, 5 armas, corriendo y en pleno salto. Entre 28 y 56 cm de media respecto al salto; codos, rodillas, huesos, pies y tirones. Probado que falla con una rodilla o un codo al revés.
- [x] `verify-estela.mjs`: hoja a menos de 5° por punto en 8 ataques; los mismos enemigos golpeados que antes, uno a uno; editor quieto y corriendo.
- [x] 431 pruebas unitarias, las `verify-editor-*`, `verify-ronin`, `verify-vault`, `verify-all` y el robot.
- [x] Capturas del antes y el después.
- [ ] Android: sin probar y sin medir fps.
- [ ] Daniel lo ve en el móvil.

## Siguiente
- r2-6: propuesta para la katana. **Los tajos de la katana son de Daniel: se le enseña antes de tocar nada.**
- r2-7: 2 o 3 distancias de cámara para que elija.
- r2-8: golpes con niveles.
