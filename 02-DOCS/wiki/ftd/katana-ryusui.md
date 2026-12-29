---
author: Daniel
branch: claude/funny-kowalevski-707b7a
status: done
---
# Katana Ryūsui: la katana otra vez, con los golpes de un vídeo (29 dic 2026)

## Intent
Daniel mandó un vídeo de Instagram (demostración de efectos «Water Slash», de halcnes) y pidió recrear esos golpes y ponerlos en una copia de la katana, como arma aparte, para probarlos. La katana de siempre no cambia.

## Scope
**Dentro**
- Arma nueva `ryusui` («agua que fluye»): misma hoja, mismo especial (lanzar la espada) y misma velocidad que la katana.
- Toque: combo de 7 tajos (`ryusui:s1`…`s7`). Mantener y soltar: combo aéreo de 4 tajos (`ryusui:ra`). Atacar en el aire: el picado (`ryusui:plunge`). Postura de carga `ryusui:cg`.
- Todo editable en `editor.html`. Sin botones nuevos.

**Fuera**
- Los efectos de agua: el vídeo es de un paquete de pago y Daniel pidió las animaciones. La estela es la tinta del juego.
- No se copia ningún archivo del vídeo: las posturas se han escrito a mano mirando los fotogramas.
- Publicar en `main`.

## Checklist
- [x] Clips iguales en juego, editor y `animaciones/` — `verify-ryusui.mjs`
- [x] Combo de 7, cargado de 4 golpes y picado, cada uno da al enemigo — `verify-ryusui.mjs`
- [x] Cuerpo creíble: huesos, codos, rodillas, pies — `verify-ryusui.mjs`
- [x] Posturas comparadas con el vídeo — capturas
- [x] Alta en armería, dojo, forja, martillos, estilo, despertar, siluetas, Mesa AR y editor (sin estilo Ryū, a propósito: es un arma de prueba) — pruebas unitarias y e2e de armas
- [x] Daño parecido al de la katana — `tools/equilibrio/basicos.mjs`
- [x] La katana de siempre, intacta — `verify-katana.mjs`
- [x] Textos, relevo, hoja de ruta y hoja de equilibrio

## Evidence
29 dic 2026, en el PC con Chrome sin ventana:
- `verify-ryusui.mjs`: 17 de 17. Ningún hueso se estira, ninguna rodilla ni codo al revés, manos y pies a 2,2 cm de su sitio como mucho.
- `npm test`: 723 de 723.
- Limpias: katana, armas, cargados, láminas, despertar, dojo-c2, las cinco del editor, ronin, peso, tinta, estela, c2, c2-equilibrio, contratos, companero, destellos, taller, all, publicar y las dos de las gafas (`xr`, `xr-efectos`).
- `basicos.mjs`, daño por segundo sin bendiciones, Ryūsui frente a katana: contra uno 68 y 69; contra ocho 323 y 345. Legendaria Letal: 167 y 166; 750 y 788.
- Combo aéreo con la carga completa: 152 al de delante en 1,4 s. Machacar el básico rinde más, así que no abusa.
- Capturas de los 7 tajos, el combo aéreo y el picado, comparadas con los fotogramas del vídeo.

**Sin ejecutar:** Android y gafas de verdad, y una sala con dos móviles con esta arma. La revisión por otro agente que pide `rsc risk` tampoco se hizo.

## Next
Que Daniel la pruebe en el dojo y diga qué golpe no se parece al vídeo. Si le gusta, decidir si sustituye a la katana, si lleva estilo Ryū y cuánto cuesta desbloquearla.
