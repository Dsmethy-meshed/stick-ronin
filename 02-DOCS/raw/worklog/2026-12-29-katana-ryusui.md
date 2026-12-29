---
type: worklog
title: Katana Ryūsui, los golpes de un vídeo en una copia de la katana
timestamp: 2026-12-29T19:30:00+01:00
---
# 2026-12-29 · Katana Ryūsui

- **Petición de Daniel:** estudiar un vídeo de Instagram y poner sus golpes en una copia de la katana.
- **Cómo se estudió:** en el navegador, sin iniciar sesión ni descargar nada. Se miró el vídeo fotograma a fotograma y se apuntó cada postura: cadera, tronco, giro, pies, manos y hoja.
- **Cómo se hicieron las animaciones:** un guion convierte esas posturas, dadas desde fuera (derecha, arriba, delante), al formato del editor, y avisa si una mano o un pie no llega o si la hoja se mete en el cuerpo o en el suelo.
- **Lo que hubo que arreglar:**
  - Un ataque solo daba una vez a cada enemigo: el combo aéreo de 4 cortes contaba como uno. Ahora un golpe puede llevar `re:true`.
  - El daño «cargado» caducaba a los 0,7 s y el combo aéreo dura 1,2: `kgSrc` lo mantiene hasta el final.
  - La armería y el dojo daban por hecho que toda arma tiene estilo.
  - Con el daño de la katana (1,2) pegaba un 40 % menos por segundo, porque solo 1 de cada 7 golpes es crítico: 1,9.
- **Finales de línea:** `npm run build:engine` escribe LF y Git avisa de todos los archivos de `engine/`; solo cambian de contenido los que tocan.
