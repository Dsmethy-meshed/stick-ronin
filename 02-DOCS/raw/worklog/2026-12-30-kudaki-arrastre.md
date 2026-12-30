---
type: worklog
title: Arrastre, el especial nuevo del Tekkō Kudaki
timestamp: 2026-12-30T19:15:00+01:00
---
# 2026-12-30 · Arrastre del Tekkō Kudaki

- **Petición de Daniel:** «Modifica el agarre y haz algo mas interesante porfavor».
- **Decisión:** solo cambia el Kudaki; el agarre del Tekkō se queda. Sin botones nuevos: el mismo especial, guiado con el joystick.
- **Cómo es:** coger, correr llevándose a los que cruza, saltar girando y caer sobre el montón.
- **Lo que hubo que arreglar:**
  - Al caer, el rōnin se quedaba de pie sobre las cabezas del montón: el meteorito ya no las pisa.
  - El golpe seco del picado bloqueaba el estallido fuerte de la caída.
  - El zombi cogido iba un paso por detrás y cambiaba de postura: ahora lleva la cabeza en la mano.
  - En las islas, al frenar en el borde, podía saltar sobre el vacío y caerse: vuelve al último sitio firme.
- **Sin medir:** el daño por segundo del especial. `tools/equilibrio/basicos.mjs` solo mide los golpes normales.
