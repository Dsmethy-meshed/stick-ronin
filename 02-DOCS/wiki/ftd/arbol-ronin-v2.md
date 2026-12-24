---
type: feature
title: Árbol del rōnin v2 — recursos, logros, bestiario y salidas
timestamp: 2026-12-08T23:10:00+01:00
status: hecho (en dev, sin probar en Android)
---

# Árbol del rōnin v2

## Intención
Daniel (8 dic 2026) pidió:
- un árbol **mucho más extenso**;
- que pida **varios tipos de logros** y **distintos recursos**;
- que desbloquee **enemigos** que luego pueden salir;
- poder **empezar en la oleada 10**.

## Investigación (juegos incrementales y roguelites)
- **Antimatter Dimensions y Melvor Idle:** cada moneda sale de una actividad distinta; los logros desbloquean cosas, no solo dan puntos.
- **Hades:** el espejo y el Pacto de castigo (retos que suben la recompensa) usan varias monedas: oscuridad, llaves y gemas.
- **Vampire Survivors:** los desbloqueos piden una hazaña concreta («sobrevive X con Y»).
- **The Tower:** permite empezar en una oleada más alta («wave skip»).
- **Rogue Legacy:** el árbol es un mapa con ramas.
- **Skill `roguelike-game-designer`** (instalada en `.claude/skills/`, guía `references/meta-progression-unlocks.md`):
  - separar los tipos de progresión: poder, opciones y retos;
  - hacer para cada moneda la tabla de dónde sale y en qué se gasta;
  - que ningún desbloqueo empeore la partida sin que el jugador pueda elegir. Por eso los enemigos del bestiario **se pueden apagar**;
  - convertir la ventaja de dificultad en contratos opcionales.
- **qbx_skills (FiveM):** nodos que piden uno o todos sus padres.

## Qué hay (código: bloque «ÁRBOL DEL RŌNIN v2» de `index.html`)

### Recursos (`MTRES`)
| Recurso | Dónde se guarda | De dónde sale |
|---|---|---|
| 🪙 oro | `META.gold` | bajas y oleadas |
| 角 tsuno | `META.r` | onis (1 cada uno, 0,5 los del goteo), jefes 8 y campeones 0,5 |
| 霊 rei | `META.r` | yokai (1), +1 por variante, voladores 0,3, kurage 0,5, zombis 爆 y 狂 0,25 |
| 桜 sakura | `META.r` | cada oleada en el bosque o con prestigio (1 + oleada/5), y +3 por jefe en el bosque |
| 印 hanko | `META.r` | solo de los logros |

- Los recursos ganados en la partida van en `RUN.res` y pasan a la cuenta con `mtBank`. `RUN.resBk` evita contarlos dos veces al continuar una partida guardada.
- Multiplicadores (`mtResMul`):
  - Cosecha y Cazador de yokai: +10 % por nivel;
  - retos 難;
  - prestigio y bosque: ×1,5.

### Logros (`LGS` → `LG`, 58)
- Hay 18 estadísticas guardadas en `META.s`:
  - bajas, yokai, onis, Ō-oni y Karura;
  - campeones;
  - oleada más alta en azoteas y en el bosque;
  - oleadas superadas y oleadas sin recibir daño;
  - esquivas perfectas y ejecuciones;
  - cofres, transformaciones y fusiones;
  - partidas;
  - armas desbloqueadas y oro total.
- Cada estadística tiene de 2 a 7 metas, y cada meta da 印.
- Al cumplir un logro sale un aviso (`#lgT`).
- Los logros ya cumplidos se dan en cuanto carga la página.

### Nodos (`MTN`, 62 en 7 ramas)
- Cada nodo tiene:
  - fila y columna;
  - niveles;
  - valor por nivel;
  - coste en varios recursos, que sube ×1,55 por nivel;
  - nodos previos;
  - a veces, un logro obligatorio.
- Las filas siguen pidiendo nivel de prestigio 威 (`MTREQ`).
- Ramas:
  - **力 Fuerza:** daño, velocidad, crítico, daño del crítico, recarga, Matajefes, Verdugo (+ejecución 忍殺), Furia (por debajo de media vida), Herencia I y II (armas Raras o Épicas).
  - **命 Vida:** vida, movimiento, cura, defensa, regeneración, Reflejos (ventana de esquiva perfecta), Viento (recarga del dash), Escudo (anula el primer golpe de cada oleada), Segunda vida y Tercera vida. Desde el 24 dic 2026, también Pies de gato (+15 % de aguante en las paredes, 5 niveles) y Paso de sombra (+10 % de velocidad en ellas, 3 niveles).
  - **運 Fortuna:** oro, cambios de cartas, destierros, toishi, 魂 al empezar, tienda más barata, cuarta carta y Cosecha.
  - **宝 Tesoro:** cofres antes, empezar con objetos (y a nivel 2), cofre dorado, +1 hueco, cofre doble, Atajo y más objetos en el cofre del jefe.
  - **鍛 Forja:** acero al empezar, fusión, venta, menas, armas Buenas al empezar, piedra de los kami y más botín.
  - **鬼 Bestiario:** Nure-onna, Kurage-hi, incursiones, variantes, campeones, Amanojaku y dos zombis **nuevos**: 爆 Bakudan, que estalla al morir, y 狂 Kyō, que se enfurece a media vida. Cada uno da oro (`MTBG`). Una vez comprado, se puede **apagar** desde el detalle (`META.off`); apagado, no sale y no da su oro.
  - **道 Camino:** salida en las oleadas 5, 10, 15 o 20 (`mtSkip`), Ventaja (bendiciones extra al saltar) y los retos 難: 風 viento (zombis +25 % de velocidad, botín ×1,3), 鉄 hierro (+50 % de vida, ×1,4) y 血 sangre (sin cura entre oleadas, ×1,5). Se suman.

### Cómo funciona la salida en una oleada alta (`mtSkip`)
1. Después de la primera bendición se salta a la oleada elegida.
2. A cambio te dan:
   - `round(0,6·(oleada−1))` bendiciones extra (`G.skipC`) y una más por nivel de Ventaja;
   - 12 魂 por oleada saltada;
   - armas Raras desde la salida 10 y Épicas desde la 20;
   - un toishi cada 5 oleadas.
3. Las oleadas saltadas no dan oro.

### Partidas guardadas de antes
- Sin `META.v`: conservan los nodos que ya tenían (mismos ids).
- El bestiario se les da como ya desbloqueado (`MT_OLDB`) para no quitarles enemigos.
- Con el bosque ya abierto, se les apunta la oleada 20 como la más alta.

## Economía (para completarlo todo)
| Recurso | Coste total |
|---|---|
| 🪙 oro | 34 775 |
| 角 tsuno | 413 |
| 霊 rei | 467 |
| 桜 sakura | 110 |
| 印 hanko | 172, de 232 que dan todos los logros |

## Pruebas
Pruebas en el navegador con Playwright (`__tree.mjs` y `__tree2.mjs`, sin subir):
- Una cuenta nueva empieza con el bestiario cerrado.
- Comprar nodos funciona, igual que apagar y encender un enemigo.
- Al comprar Filo ×3, el daño sube y el coste se multiplica ×1,55 por nivel.
- La salida en la oleada 5 da 2 bendiciones extra y deja la partida en la oleada 4, con la forja abierta.
- El aviso de logro sale.
- Los recursos se ingresan bien.
- Se ve bien en vertical (412×860) y en horizontal (915×412 y 740×360).
- No hay errores.
- `npm test` 33/33; e2e sin errores.

## Repaso de UI móvil (8 dic 2026, con la skill Impeccable: auditoría y craft-floor)

### Qué se encontró
| Fallo | Dónde |
|---|---|
| Al tocar una habilidad, el detalle y el botón de comprar quedaban fuera de la pantalla | 360×640 |
| El botón de volver quedaba cortado | en horizontal |
| Pestañas de 27 px de alto | en horizontal |
| El detalle se montaba encima del árbol | 640×360 |
| Nodos con emoji (⚔ ❤ 🎲…) mezclados con kanji | todo el árbol |
| La salida se elegía pulsando varias veces el mismo botón | armería |
| Los retos solo decían «難 風 ✔» | armería |
| Los zombis nuevos 爆 y 狂 no tenían botón | dojo |
| Los botones «Árbol» no avisaban de que había algo que comprar | portada y pantalla de muerte |
| El menú Info y CLAUDE.md seguían hablando del árbol antiguo | textos |

### Qué se cambió
- El árbol ocupa la pantalla justa:
  - solo el árbol se desplaza (`.mtsc`, con un degradado abajo que indica que hay más);
  - el detalle y el botón de volver quedan siempre a la vista;
  - en horizontal, el detalle va a la derecha con el botón de comprar debajo del texto.
- Pestañas de 44 px de alto (36 px en horizontal).
- Al abrir una pestaña se selecciona sola la primera habilidad que puedes comprar.
- Todos los nodos llevan kanji. Los de salida usan dos (十五, 二十).
- Armería: un bloque con «道 Empezar en» (1 · 5 · 10 · 15 · 20, se toca directamente), «難 Retos» con nombre (風 Viento, 鉄 Hierro, 血 Sangre) y el botín total.
- Dojo: botones 爆 Bakudan y 狂 Kyō.
- Aviso ● rojo en los botones «Árbol» de la portada, de la muerte y de la armería.

### Comprobado (Playwright)
- Tamaños: 360×640, 412×915, 640×360 y 915×412, con pantalla táctil.
- Ningún botón queda fuera de la pantalla y no hay desplazamiento horizontal.
- La salida en la 10 y los retos llegan a la partida.
- El dojo saca 爆 y 狂.
- Sin errores, 33/33 tests y e2e en verde.
- El detector de Impeccable solo marca el brillo dorado de rareza y cofres. Es intencionado: el estilo del juego pide brillos en vez de texto.

## Dibujo del árbol (13 dic 2026)

- Cada pestaña es una rama que crece de abajo arriba (`mtRender`): corteza en SVG con curvas, savia del color de la rama en lo abierto, flores de cerezo en lo comprado y el sol rojo detrás. Se abre por el tronco y conserva el desplazamiento al comprar.
- Los kanji de los nodos son ahora dibujos (`tools/iconos`). En la Mesa AR sale el árbol entero: `mesa-ar-quest.md`.

## Pendiente
- Probarlo en Android y ajustar los costes.
- Qué hacer con los recursos que sobran cuando el árbol está completo.
- Pasarlo a la hoja de equilibrio.
- El ranking no distingue las partidas que empiezan en una oleada alta.
