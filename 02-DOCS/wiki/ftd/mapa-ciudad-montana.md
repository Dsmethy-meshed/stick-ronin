---
type: ftd
title: Ciudad de la montaña 山の町 (mapa 0 ampliado)
timestamp: 2026-12-09T01:30:00+01:00
---

# Ciudad de la montaña 山の町

## Intención
Daniel pidió el mapa original unas 4 veces más grande, con secretos y con todo tipo de detalle, y pasó como referencia una ciudad japonesa en tinta y low poly en una ladera.

## Qué se ha hecho
- **Tamaño:** de 39×39 m a 78×78 m (`TOWN.bound` 39, antes `BOUND` 19,5). Usa `WB()` como siempre.
- **Niveles** (bloque «CIUDAD DE LA MONTAÑA» de `index.html`; la cámara mira a +z, así que el castillo queda al fondo):
  - pueblo abajo, con plaza, calle mayor y calles transversales llenas de casas;
  - terraza media a 4 m, con la torre yagura;
  - terraza alta a 8 m, con el castillo sobre muralla ishigaki;
  - colina de la pagoda a 8 m, con un rellano a 4 m;
  - barranco entre las dos colinas, con puentes cubiertos y un pilar de roca;
  - colina oeste a 4 m, con el camino de torii y el santuario;
  - 8 escalinatas.
- **Piezas hechas con sculta:**
  - El generador es `models/src/ciudad/kit_gen.py`, que escribe un `.sculta` por pieza y exporta `models/ciudad/*.glb`.
  - Hay 20 piezas: machiya, machiya_b, kura, yagura, castillo, pagoda, dobei, roca, roca_b, pino, cipres, toro, farol, farol_b, torii, puente, valla, pozo, barriles y campana.
  - Para regenerar: `python models/src/ciudad/kit_gen.py [pieza…]`. Luego sube `TOWN.v` en `index.html`.
- **Dibujo:**
  - Cada pieza se une en una geometría con el color de cada parte en los vértices (`townGeo`) y se dibuja con una `InstancedMesh` (19 llamadas en total).
  - Lleva tinta `sumi()` y transparencia por puntos (`iF`, `townFade`) cuando una casa o una torre te tapa.
  - Terrazas, escalones y cuerdas de farolillos van en una sola malla facetada (`townVisual`). Las caras son de roca o de sillares con talud.
  - Mientras cargan los GLB (o si fallan) se ven las cajas de colisión.
  - Unos 105 000 triángulos de piezas y 11 000 de terreno.
- **Colisiones:**
  - Cada pieza tiene sus cajas en `TOWN.KIT` (se giran en cuartos de vuelta con `tRot`).
  - Los escalones son cajas `st` (se suben andando).
  - Las colisiones no dependen de que cargue un GLB.
- **Zombis trepadores:** `forZ`, `forPick` y `forEdge` valen ahora en los dos mapas.
  - En la ciudad trepan por `TOWN.cols`, que son las caras de las terrazas cada ~5 m y las esquinas de las casas y torres.
  - Cada columna lleva `y0`, su base, para no elegir una que empieza más arriba que el zombi.
  - La velocidad extra sigue siendo solo del bosque.
- **Aparición:** `spawnZombie` pone a los zombis a la altura del suelo que hay bajo ti (terrazas), con `groundAt(x,P.y+2.5,z)`. Los 4 primeros usan `spawnZombie`.
- **Fondo:** dos capas de montes y 9 pagodas lejanas en aguada, sin niebla.
- **Secretos 秘** (`TOWN.sec`, `townStep`), marcados con un rombo rojo que gira:
  1. **Cueva del ermitaño:** un túnel en la terraza alta, tapado por un pino y una roca. Su techo se transparenta cuando estás dentro.
  2. **Cima de la pagoda:** se llega con el gancho, piso a piso.
  3. **Jardín de la campana:** al fondo del barranco. Se entra trepando las rocas o cayendo desde un puente.
  4. **Nido de la yagura:** el tejado más alto.
  - **Premio:** la primera vez que llegas a cada secreto en una partida (`RUN.sec`, bits) recibes 40 + 8·oleada de oro, 1 印 hanko y, en partida normal, un cofre dorado (`chestSpawn`, que ahora acepta una altura).
  - Hay un logro nuevo, `secr` 秘 «Secretos de la ciudad» (1/4/12). En total hay 61.
- **Textos:**
  - ayuda ℹ (párrafo «Ciudad de la montaña»);
  - armería («Mapa: Ciudad de la montaña»);
  - dojo («Ir a la ciudad»).

## Pruebas
- Comprobé la sintaxis con `node --check` y pasé `npx vitest run` (41 pruebas en verde).
- Pruebas con Playwright (arnés local `__town.mjs`, sin subir):
  - se sube la escalinata andando;
  - los secretos dan el cofre;
  - 7 de cada 10 zombis llegan a la terraza en unos 12 s;
  - el cambio al bosque y de vuelta funciona (`BOUND` 28 y 39);
  - la cueva transparenta su techo;
  - no hay errores en la consola.
- **Rendimiento** en móvil simulado (412×915, CPU ×4, GPU real, oleada 6 con ~47 zombis): 58,5 fps, frente a 58,0 del mapa viejo.

## Pendiente
- Que Daniel lo pruebe en Android.
- Valorar trocear las instancias por zonas para descartar lo que queda fuera de la vista. Hoy cada tipo de pieza se dibuja entero.
- Más secretos y detalles: interiores, ropa tendida, carteles y estandartes.
- El lobo 狼 como enemigo de la ciudad.
- `mapas/bosque.json` y el addon de Blender no cambian: solo afectan al bosque.

## 9 dic 2026 · arreglos tras la prueba de Daniel en Android
- **Guirnaldas:** las cuerdas eran cajas negras con cubos rojos. Ahora son una pieza procedural de Blender (`models/src/ciudad/guirnalda.py`, `blender -b --factory-startup --python …`): cuerda de dos cabos trenzados en catenaria, farolillos chōchin con costillas, tapas, banda y borla, y shide de papel en zigzag. Tres largos (4,5, 6,5 y 9 m; 1164-2124 triángulos). En `townLoad`, cada cuerda usa la de largo más parecido y la estira de un anclaje al otro (`p.m`). Se quitaron las cajas de cuerda y los `farol` sueltos.
- **Punto rojo del especial:** `pipsHUD` no repintaba entre el 94 y el 100 % (la huella redondeaba igual que «listo»). Probado: al 94 % se ve parcial y al poder lanzar sale lleno.

## 9 dic 2026 · borde natural, valla, objetos y árboles de Blender (petición de Daniel)
- **Guirnaldas:** antes salían en posiciones fijas y algunas colgaban en el aire. Ahora solo van entre dos casas que se miran de frente a través de una calle (2,4-9 m, sin nada en medio), de alero a alero (62 % de la altura del cuerpo), con 3,2 m entre guirnaldas y 34 como mucho.
- **Borde natural:** `townEdge` hace un cuadrado redondeado (superelipse n=4,2) con entrantes de 0-3,6 m, suavizado, que se aparta solo de lo importante (escalinatas, castillo, santuario, campana, pagoda, puentes, yagura y cueva). Nada fuera del borde y ninguna casa a menos de 3,5 m (`tP`).
- **Valla japonesa:** tramos de ~3 m por todo el borde, 板塀 de tablas con tejadillo en el pueblo y 四つ目垣 de bambú en las colinas. Detrás, cajas invisibles de 9 m sin gancho (760) para no salir saltando.
- **Fuera de la valla:** suelo oscuro de tierra y musgo, y 150 sugi, cipreses, pinos y rocas sin colisión.
- **Seguridad:** `mapIn`/`mapPull`. Los zombis no aparecen fuera; menas dentro; cada 20 ticks, un enemigo o el jugador que quede fuera vuelve dentro. Medido en la oleada 6: 0 fuera.
- **Objetos:** 18 cajas y carros (daihachi-guruma apoyado y volcado) arrimados a las paredes, sin tapar la calle mayor, la plaza ni las escalinatas; más cajas en la periferia.
- **Árboles con geometry nodes** (`models/src/ciudad/blender_kit.py`): matsu (tronco torcido por ruido según la altura, ramas en espiral de 137,5° con almohadillas de follaje deformadas por ruido) en dos variantes, y sugi en pisos de conos (ciprés y grande).
- **Arreglo de paso:** la fila de casas de z=15,4 casi nunca salía porque la machiya_b pisaba la calle 0,1 m; ahora va en 15,5.
- **Rendimiento:** instancias por pieza y por celda de 27 m. Móvil simulado (CPU ×4, 412×915, oleada 6): 58,5 fps, igual que antes.
- **Pendiente:** las terrazas que quedan fuera de la valla siguen siendo cuadradas por debajo del bosque; prueba en Android.

## Terrazas sin cubos, suelo con textura y objetos pequeños (9 dic 2026)
Daniel: «no las hagas cubos simples… añade más props simples que llenen la escena de vida aunque esté todo muerto» y «algo de deformación al terreno y textura al suelo».
- `townVisual`: las colisiones siguen siendo cajas; solo cambia el dibujo. Ruido continuo en coordenadas del mundo (`vn`, `fbm`) para que caras vecinas casen.
  - Roca (`rockFace`): bultos hacia fuera, esquinas rotas en diagonal, pie ensanchado, ceja irregular que baja hasta 0,35 m, vetas y grietas, y un reborde de musgo que une la cima con la ceja.
  - Ishigaki (`stoneFace`): talud curvo de 0,8 m, hileras de sillares con almohadilla, juntas oscuras, esquinas sangi-zumi y piedras de remate.
  - Cimas (`topFace`): celdas de 1,6 m con musgo, tierra y grava (losas claras en las de piedra).
  - Suelo de abajo: celdas de 1 m con tierra, musgo, grava y manchas; calles y plaza con losas irregulares y alguna arrancada. Se quitó la rejilla de líneas de 2 m.
- 13 objetos nuevos en `blender_kit.py` (`oke`, `kame`, `lena`, `tawara`, `kasa_rota`, `kanban`, `jizo`, `tablas`, `tendedero`, `hierba`, `gorinto`, `piedras`, `farol_suelo`; 18-864 triángulos), sin colisión y con giro libre `p.ry`. Reparto: ~80 contra paredes de casas, ~60 por calles y terrazas, derrumbes y hierba al pie y en la ceja de los muros, hierba bajo los árboles, fila de jizō junto al camino de los torii y cementerio de gorintō junto a la pagoda (~400 piezas en total).
- `TOWN.v` = `20261209e`. Prueba: CPU ×4, 412×915, oleada 6: 55 fps con 49 zombis, 0 fuera, 0 errores; vitest 41.

## Menas en las paredes (9 dic 2026)
Daniel: «que las menas solo salgan en paredes de terreno elevado… ya no te aparece una baliza encima… no desaparecen al terminar una ronda… no siempre te dan piedra».
- `menaSpot`: en la ciudad, incrustadas en paredes de terrazas de 1,5 m o más (a 0,55-1,3 m de altura, con suelo libre delante, lejos de escaleras y a 3 m de otra). En el bosque, que no tiene terrazas, siguen en el suelo.
- Sin baliza 3D ni marca ⛏ en pantalla, sin aviso «¡Menas!». Roca gris con vetas de un color al azar (`MENA_VC`: hueso, celeste, rojo, oro, violeta, verde, naranja) que es solo decoración y no dice qué hay dentro.
- No se borran al acabar la oleada: cada oleada añade 2-3 (+ nodo Minero), tope `MENA_MAX` 10. Se vacían al empezar partida (`fjReset`).
- `menaLoot`: piedra 45 % (cae delante de la pared), tama 2-4 20 %, acero 15 %, oro 10 %, vacía 10 %.
- Ayuda de la forja y mensaje «Sin piedras» actualizados.
- Prueba: 5 llamadas a `menaSpawn` → 10 menas, todas en pared; 0 marcas en pantalla; romper una da botín; 0 errores.
