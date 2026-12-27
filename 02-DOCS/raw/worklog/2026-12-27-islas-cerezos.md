---
type: worklog
title: Islas de los cerezos
timestamp: 2026-12-27T23:00:00+01:00
---
# 27 dic 2026 · Islas de los cerezos

- **Qué:** mapa 1 nuevo con la lámina de Daniel. Cuatro islas, cinco puentes, barco, balcones y vacío de verdad. Sustituye al bosque de sakura.
- **Por qué:** lo pidió Daniel. A mitad de camino vio los árboles y dijo «parece un cilindro feísimo» y «se ve demasiado plano y cutre»: se rehicieron tronco y copa.
- **Archivos:** `src/engine/cerezos.js`, `index.html`, `src/engine/sumie-post.js`, `src/engine/xr-table.js`, `models/cerezos/`, `models/src/cerezos/`, `tests/unit/cerezos.test.js`, `tests/e2e/verify-cerezos.mjs`.
- **Resultado:** oleadas, balcones, puentes y jefes comprobados. En móvil simulado, el doble de fps que la ciudad en la misma tanda.
- **Lo que solo fallaba a veces:** zombis que saltaban al vacío al bajar corriendo de una terraza zombis que se subían de canto a la barandilla, un bordillo de 5 cm al final de un puente y huecos de medio metro entre piezas donde no cabe un jefe. Una prueba que pasa una vez no basta con enemigos al azar: repetirla y quitar el azar (`zt`, `yr`).
- **Siguiente:** que Daniel lo juegue en su Android.

## Aprendido
- Un árbol creíble sale de hebras que se funden, no de un cilindro deformado. Las raíces y las ramas son la misma hebra.
- Una copa de bolas se ve plana. La que convence es una bola oscura dentro y ramilletes pintados que miran a la cámara por fuera.
- El filtro de tinta convierte rosas y marrones en granate. Un color que deba salir tal cual necesita su marca en el alfa.
- Un agua transparente que escribe profundidad se lleva un marco negro del filtro. Va con `depthWrite:false`.
- Si Blender falla a mitad, el GLB viejo sigue ahí y parece que todo va bien. Mira la fecha del archivo.
