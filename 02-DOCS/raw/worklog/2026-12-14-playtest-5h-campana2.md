# Maratón de 5 Horas · Playtest Autónomo Multi-Agente y Auditoría de Progresión (`dev` · base `v1.8` / `006c01c`)

- **Fecha de inicio:** 2026-12-14 (madrugada CET)
- **Rama probada exclusivamente:** `dev` (`006c01c`, sincronizada con el lanzamiento reciente de `v1.8`; ningún test ni push toca `main`)
- **Coordinador:** Antigravity (Experto en Progresión y Balanceo de Survivors-like / Bullet-Heaven)
- **Flota de Subagentes Playtesters:** Subagentes ligeros (`flash` / `flash_lite`) ejecutando partidas reales en Chrome headless + WebGL mediante `tests/e2e/playtest-bot.mjs` sobre servidor local de `dev`.
- **Duración programada:** 5 horas continuas (15 rondas × 20 min mediante cron autónomo + tandas paralelas de subagentes).

---

## 1. Inventario de Fuentes de Datos Reales en `dev` (`balance-check` Inventory)

| Sistema / Tabla | Estado | Ubicación en `index.html` (`dev`) | Resumen cuantitativo verificado |
|---|---|---|---|
| Daño base y combos (`WBASE`, `ATK`, `KAI`) | **FOUND** | L1593–1645, L4275–4279 | 12 armas con daño interno `0.75` (`nito`) a `2.4` (`maza`), críticos condicionales `×1.8` a `×3.0`. |
| Desbloqueo de armas (`WPU`) | **FOUND** | L5679–5693 | 4 libres (`katana`, `nito`, `yumi`, `tanegashima`); 8 bloqueadas por bajas recogiéndolas del suelo (`200` a `1.000` bajas, **4.500 bajas acumuladas**). |
| Estilos `Ryū` y maestría (`RYU`, `RYU_UP`, `STY`) | **FOUND** | L4340–4349, L5141–5157 | 12 estilos (desbloqueo al vencer a un jefe con el arma en mano; niveles 1–5 a `[0, 100, 300, 700, 1500]` bajas). |
| Bendiciones Kago, Dúos, Legendarias y Fusiones (`KAMI`, `DUO`, `SHINPO`, `FUS`) | **FOUND** | L4280–4324, L4965–5064 | 8 dioses × 5 ranuras + pasiva, 12 dúos, 8 legendarias (`SHINPO`), 28 fusiones elementales (`FUS`, piden Nv 2 + Nv 2 y liberan 1 ranura). |
| Martillos `Tsuchi` (`TSUCHI`) | **FOUND** | L4326–4338, L5251–5256 | 4 por arma (48 total), ofrecidos en oleadas `4, 9, 14, 19`. |
| Forja, Rareza, Afilado y Ofuda (`FJ`, `OFU`) | **FOUND** | L5747–5850, L5908–5962 | 4 rarezas (`×1, ×1.15, ×1.3, ×1.5` daño y `+0/6/12/20 %` vel/carga/cd), 7 niveles de afilado (`-15 %` a `+50 %` + `+20 %` global en Divina). |
| Cofres, Objetos pasivos y Transformaciones (`CH`, `DOGU`, `DGREC`, `HENGE`) | **FOUND** | L4354–4361, L5363–5413 | Cofre cada `round(30 * 1.25^n)` puntos de baja; 10 `DOGU` (6 huecos, Nv 1–5); 5 parejas Nv 3 (`Nv 2` con `Atajo`) → 5 `HENGE`. |
| Escalado de oleadas, tardío, Bosque y Prestigio (`KG`, `lateK`, `waveCount`, `FORH`, `MT.pres`) | **FOUND** | L4088, L4253–4273, L5355, L5613–5616 | `zhp(w) = (0.6 + 0.25*(w-1))*1.07^(w-1)*lateK(w,'hp')`; `waveCount` tope 220; Bosque `×2.6` vida / `+8` oleadas equivalentes; Prestigio `×1.8` vida; Reto Hierro `×1.5` vida. |
| Árbol del Rōnin v2 y Logros (`MTN`, `MTRES`, `LGS`) | **FOUND** | L5510–5637 | **60 nodos / 168 niveles** en 7 ramas (`×1.55` coste por nivel). Coste total: **34.775 🪙, 413 角, 467 霊, 110 桜, 172 印**. 61 metas de logro dan **244 印** máximas (**+72 印 sobrantes sin sumidero**). |
| Telemetría de jugadores reales en producción | **ABSENT** | N/A | Se suple con simulación intensiva multi-agente durante 5 horas sobre `dev` en las 5 bandas de cuenta (`fresh`, `early`, `mid`, `functional`, `max`). |

---

## 2. Catálogo Vivo de Bugs y Anomalías Detectados en `dev` (`v1.8` / `006c01c`)

> Todos los hallazgos incluyen línea exacta verificada sobre `index.html` (`006c01c` en `dev`), impacto en progresión/combate y solución propuesta para la hoja de ruta.

### B-01 · CRÍTICO (Progresión / Estilos `Ryū` y Emblemas): Matar al jefe Ōmukade (oleada 15) NO desbloquea el estilo `Ryū` del arma ni suelta emblema de jefe
- **Ubicación:** `index.html` L4796 (`if((e.kind==='ooni'||e.kind==='karura')){kgDropKamon(e);ryuUnlock(weapon().id);kgVib([40,60,80],true)}`).
- **Problema:** La Armería promete literalmente *«Reto: vence a un jefe con la <Arma> en la mano»* (L5701), pero al introducir a Ōmukade en la oleada 15 se olvidó añadir `e.kind==='omukade'` en L4796. El jugador vence al jefe de la oleada 15 y no recibe ni el desbloqueo del estilo `Ryū` ni el `Kamon` garantizado de jefe.
- **Solución propuesta:** Unificar con helper `isBossKind(e.kind)` (`ooni | karura | omukade`) en L4796 y en todas las comprobaciones de jefe.

### B-02 · CRÍTICO (Economía intra-run): Ōmukade da `2` almas (`魂`) de yokai común en vez de `20` almas de jefe justo antes de la Tienda del Tanuki
- **Ubicación:** `index.html` L4782 (`kgTama(e.kind==='ooni'||e.kind==='karura'?KG.tama.boss:...)`).
- **Problema:** Al no incluir `e.kind==='omukade'`, cae en la rama `e.kind ? KG.tama.yokai` (`2` almas en vez de `20`), recortando un **90 %** el premio de almas del jefe de la oleada 15 justo antes de abrir `kgShop()`.

### B-03 · ALTO (Combate / Exploit de muerte instantánea de jefe): `Guadaña` (`TSUCHI.kama.shini`, 18 %) y `Llama negra` (`FUS.kokuen`, 20 %) ejecutan instantáneamente a Ōmukade pese a decir «(jefes no)»
- **Ubicación:** `index.html` L5228 (`shini`) y L5013 (`FUS.kokuen`).
- **Problema:** Ambos textos en español dicen explícitamente *«(jefes no)»*, pero filtran solo `e.kind!=='ooni'&&e.kind!=='karura'`. Al bajar Ōmukade al 18 %/20 % de vida, muere de golpe.

### B-04 · ALTO (Árbol del Rōnin / Logros y Medallas `印`): Las bajas de Ōmukade se guardan en `META.s.komu`, estadística huérfana sin logro en `LGS`
- **Ubicación:** `index.html` L5623 vs L5580–5585.
- **Problema:** `mtKill` suma `mtSt('komu')`, pero `LGS` solo define `kooni` y `kkar`. Vencer a Ōmukade no otorga progreso de logros ni medallas `印`, y además reduce la frecuencia de `kooni`/`kkar` al ocupar el hueco de jefe de la oleada 15.

### B-05 · ALTO (Árbol del Rōnin / Nodo `Matajefes`): El nodo `boss` (`+6 %` a `+30 %` de daño a onis y jefes) no aplica a Ōmukade
- **Ubicación:** `index.html` L4554 (`if(M.boss&&(e.kind==='oni'||e.kind==='ooni'||e.kind==='karura'))d*=1+M.boss`).
- **Problema:** Una mejora pagada con oro y cuernos `角` específicamente contra jefes tiene efecto `0 %` contra el jefe de la oleada 15.

### B-06 · MEDIO-ALTO (IA / Estados alterados y Armadura de Jefe en Ōmukade): Sin armadura de jefe `KG.arm.boss`, sin fases 66 %/33 %, vulnerable a `Encanto`, `styTurn` y corrupción de estado `e.st='rec'`
- **Ubicación:** `index.html` L4837 (`yrMax`), L4842 (`kgBossPhase`), L4599 (`kgCharm`), L5192 (`styTurn`), L4560 (`kgBreak` fuerza `e.st='rec'`), L3941 (`ykClimb` corre sobre Ōmukade), L3637 (`heavy=.6` de yokai pequeño en vez de jefe), L4079 (`kikenSp` `危` no se muestra sobre la cabeza de Ōmukade).
- **Problema:** Ōmukade fue conectado a `bpoOn` (`幹/殺`), `mtKill` y `chestKill`, pero quedó fuera de 8 subsistemas de jefe. Si tuviera armadura y se rompiera (`L4560`), `e.st='rec'` metería un estado inexistente en la máquina de estados del ciempiés.

### B-07 · ALTO (Pathfinding / Ritmo de oleada en Ciudad `MAP=0`): Bloqueo perpendicular de zombis contra manzanas de casas (`machiya`/`kura`) con `waveQueue = 0` (`enemy_stuck_12s`)
- **Ubicación:** `index.html` L3199 (`if(e.hitN&&e.hitN[1]===0){const n=e.hitN,dn=wx*n[0]+wz*n[2];if(dn<0){wx-=n[0]*dn*1.2;wz-=n[2]*dn*1.2}}`) + L734–755 (`townLayout` manzanas espalda con espalda).
- **Evidencia empírica (Ronda 1A + 1B, 194 casos en 16 runs):** Coordenadas repetidas `[-12.2..-17.9, 0, 5.5..16.8]`, `[-5.5, 0, 4.3..5.8]`, `[-8.2..-8.7, 0, 20.2]`, `[28.6..29.9, 0, -2.9..5.8]` y `[23.5..24.8, 8, 34.2..34.9]` con `waveQueue: 0`.
- **Causa raíz exacta:** Cuando jugador y zombi están a la misma cota en calles opuestas separadas por una manzana de `machiya` (`y1 = 3.4–5.0 m`, demasiado alta para el salto de L3230 `h < 2.0 m` y sin activar trepada vertical porque `P.y ≈ e.y`), el vector `(wx, wz)` entra casi perpendicular a la normal `n` del muro. Al restar `n * dn * 1.2`, la componente tangencial lateral es prácticamente cero y el zombi queda pegado al centro de la fachada oscilando indefinidamente.
- **Solución propuesta:** Deslizamiento tangencial determinista hacia la esquina más cercana cuando `|wx*n[2] - wz*n[0]| < 0.35`, más reubicación fuera de cámara de los últimos `<= 3` rezagados tras `10 s` sin línea de visión con `waveQueue === 0`.

### B-08 · CRÍTICO (UI / Exploit y Corrupción de Oleadas en `¡JEFE SIN UN RASGUÑO!`): `kgPickOni()` olvida `KGO.dataset.done = '1'` durante los `1.800 ms` de transición
- **Ubicación:** `index.html` L5265–5268 (`function kgPickOni(i,c){... setTimeout(()=>kgEndQueue(),1800)}`), comparado con `kgPick` (L5130) y `kgPickHam` (L5255) que sí bloquean con `KGO.dataset.done='1'`.
- **Evidencia empírica (cazado en vivo por Subagente 1B en `maza` R1 y reconfirmado en `ofuda` R2):** Al no poner `KGO.dataset.done = '1'`, cualquier doble toque o toques repetidos del jugador en móvil durante la ventana de **1,8 segundos** drena `-25` de vida máxima por toque (o regala niveles gratis) y encola múltiples `setTimeout(()=>kgEndQueue(), 1800)` que se disparan en `state === 'play'`, **saltando oleadas enteras sin matar enemigos**.
- **Solución propuesta:** Añadir `if(KGO.dataset.done==='1')return; KGO.dataset.done='1';` al inicio de `kgPickOni` y proteger `kgEndQueue()` con `if(state!=='forge')return;`.

### B-09 · ALTO (Rendimiento y Bucle Infinito de Spawns con `waveQueue = 0`): `yokaiT` y `spiderT` siguen generando enemigos infinitamente si queda 1 rezagado vivo, hundiendo los FPS a `10–14 FPS`
- **Ubicación:** `index.html` L4093 (`yokaiT`) y L4097 (`spiderT`) dentro de `updateWaves()`.
- **Evidencia empírica (Ronda 2C, `inari` R1 en Oleada 5):** Con `waveQueue = 0` y zombis atrapados en bordes/pisos altos, la oleada 5 no pudo cerrarse durante `440 s`, `yokaiT`/`spiderT` siguieron inyectando enemigos hasta acumular **580 bajas en la oleada 5** y los FPS cayeron de `40–60 FPS` a **`10–14 FPS` sostenidos (`mín: 1 FPS`)**.
- **Solución propuesta:** Condicionar `yokaiT` y `spiderT` a `waveQueue > 0 || zs.some(z => z.alive && bpoOn(z))` (o pausar spawns secundarios pasados `45 s` desde `waveQueue === 0`).

### B-10 · ALTO (Spawns en Pisos Inaccesibles / Pagoda `y = 13 m` y Borde `x = 38–39`): `spawnZombie()` coloca zombis sobre aleros de la Pagoda/Castillo cuando el jugador salta o trepa (`P.y > 2.5`)
- **Ubicación:** `index.html` L2999 (`if(P.y>2.5&&Math.random()<.6){const c=BOXES.filter(b=>b!==GROUND&&Math.abs(b.y1-P.y)<2.6&&b.x1-b.x0>1)...}`).
- **Evidencia empírica (Ronda 2C, 74 atascos en `inari` R1):** Coordenadas exactas `[38, 4, 3.7..8.0]` y **`[39, 13, -2.7..2.0]`** (pisos superiores y aleros de la Pagoda/acantilado este en `x = 38..39, y = 13 m`). Al no filtrar `BOXES` para excluir aleros decorativos de Pagoda/Yagura/Castillo (`!b.ter` en pisos sin bajada), los zombis aparecen atrapados a 13 metros de altura sin ruta de descenso, bloqueando para siempre el fin de oleada.
- **Solución propuesta:** Restringir el spawn elevado de L2999 únicamente a terrazas transitables (`TOWN.T` con `!b.cave`) y tejados de `1.ª planta` dentro de `mapIn(x, z, 3.5)`.

### B-11 · MEDIO-ALTO (Diseño UX / Agencia en Bendiciones Kago): Santuarios `Hokora` aparecen sobre tejados inaccesibles y el botón `🎲 Dados` (`kgReroll`) NO cambia de Kami
- **Ubicación:** `index.html` L4862 (`pos()` en `kgWaveStart`), L4860 (`two = wave % 3 === 0`) y L5048 / L5120 (`kgPool` + `kgReroll`).
- **Problema triple verificado en código y Ronda 2C:** (1) `pos()` coloca santuarios sobre tejados de `5–19 m`; (2) en 2 de cada 3 oleadas solo hay 1 Kami forzoso (e `Inari` está vetado en la salida); (3) gastar `🎲 Dados` vuelve a sacar cartas del mismo Kami.

### B-12 · ALTO (Combate / Letalidad Invisible del Veneno `毒` y Trampa del Bestiario): `psTick()` ignora toda defensa (`SM.def`), no escala ni tiene limpieza, y fuerza `P.inv = 0; hurtPlayer(5, null)` para rematar
- **Ubicación:** `index.html` L5287–5289 (`psTick()`) y L5559–5560 (`bnure`, `bkura` en rama Bestiario).
- **Evidencia empírica (Ronda 2B):** **3 de las 4 muertes de Ronda 2B (75 %)** (`hachi` R2 Ol. 4, `fujin` R2 Ol. 6, `tsuku` R2 Ol. 11) fueron exactamente por `psTick()` (`hpBefore: 1 → 0`, `src: unknown_or_env`).
- **Problema doble:**
  1. `P.hp -= P.psD * DT` resta vida pura ignorando `SM.def`, `MTS.def` y escudos, y al bajar a `P.hp <= 1` **borra explícitamente los frames de invulnerabilidad (`P.inv = 0`)** y llama a `hurtPlayer(5, null)` para matar al jugador sin contrajuego (hacer dash o matar al causante no limpia ni acorta el veneno).
  2. Comprar `Mujer serpiente` (`80 🪙`) y `Medusas` (`80 🪙`) al principio del Árbol v2 por un minúsculo `+3 %` de oro introduce veneno letal desde la oleada 4, reduciendo drásticamente la supervivencia y el oro neto por partida de cuentas `early`.
- **Solución propuesta:** (1) El veneno nunca debe matar por sí solo (dejar a `1 HP` como en *Hades* / *Darkest Dungeon* o respetar `SM.def` y permitir reducir su duración haciendo dash); (2) subir la recompensa de activar enemigos del Bestiario de `+3 %` a `+8–10 %` de oro + drops propios de `霊`.

### B-13 · ALTO (Física de Mapa en Ciudad `MAP=0`): Los zombis saltan automáticamente la valla perimetral (`valla` `y1 = 1,1 m`) hacia el exterior (`[39, 0, 12..19.9]`) y quedan atrapados fuera del mapa
- **Ubicación:** `index.html` L679 (`valla` altura `1.1 m`) + L3230 (`if(h>.1&&h<1.7*e.s+.3){e.vy=Math.sqrt(2*G*(h+.3))...}`) + ausencia de `mapPull` tras `moveBody(e)` en `updateZombies()`.
- **Causa raíz exacta verificada:** La valla perimetral natural `TOWN.R` mide `1,1 m` de alto (`< 2,0 m` del umbral de auto-salto de L3230). Cuando un zombi roza la valla desde dentro (incluso en la **Oleada 1 sin empuje**, como ocurrió en `Fūma` R2 con `1` zombi en `[39, 0, 19.7]` durante `6.320 s` sim), L3230 le hace saltar por encima de la valla hacia el bosque decorativo exterior hasta `BOUND = 39`, donde el jugador no puede salir para matarlo.
- **Solución propuesta:** Añadir `if(MAP===0&&!mapIn(e.x,e.z,.9))[e.x,e.z]=mapPull(e.x,e.z,.9);` justo después de `moveBody(e)` en `updateZombies()` (igual que `SRWorm` ya usa `inBoundsFn: (x,z)=>mapIn(x,z,.8)` en L4035).

### B-14 · CRÍTICO (Softlock en Bosque de Cerezos `MAP=1`): `spawnYokai` usa `groundAt(x, 30, z)` y coloca Onis de incursión/goteo (`S.raid = true`) a `16–20 m` de altura sobre las copas de los cerezos gigantes
- **Ubicación:** `index.html` L3623 (`y = groundAt(x, 30, z) + ...`) + L4102 (`z.alive && z.raid` bloquea el fin de oleada).
- **Evidencia empírica (Ronda 6A, **3 de 6 runs bloqueadas = 50 % de softlock en Bosque**):** En `r6-forest-func` R2 (Ol. 16), `r6-forest-pres-max` R2 (Ol. 15) y `r6-forest-pres-nan7` R2 (Ol. 13), la oleada quedó congelada indefinidamente con `waveQueue = 0`, `oniLeft = 0` y el jugador al 100 % de vida (`295–405 HP`) porque quedaron vivos `oni` con `S.raid = true` subidos a **`[3.2, 16.1, -12.7]` y `[-5.5, 20.0, -12.7]`** (además de `kurage` a `y = 15.2 m`), completamente fuera del alcance vertical cuerpo a cuerpo (`|e.y - P.y| > 2.2 m`).
- **Solución propuesta:** Para yokais terrestres (`!FLYK[kind]`) calcular `groundAt(x, MAP===1 ? 3.5 : 12, z)` evitando cajas de copas/árboles (`b.nh`), y añadir red de seguridad en `updateYokai`: si un `oni` en `MAP===1` está a `S.y > 4` sin estar saltando, bajarlo al suelo `y = 0`.

### B-15 · ALTO (Progresión / Salidas `道 mtSkip` y Exploit de Ranking): Saltar a Oleada 10/15/20 pierde los Martillos `Tsuchi` previos, da `0` cofres/`DOGU` (haciendo `sw20` una trampa mortal 0/2) pero sube `Oleada 20` al Ranking global en 2 minutos
- **Ubicación:** `index.html` L5633–5635 (`mtSkip`), L5348 (`kgEndQueue` marca `d.ham = wave` tras 1 solo martillo) y L4221 / L2363 / L7169 (`submitScore` no distingue `RUN.sw > 1`).
- **Evidencia empírica (Ronda 5A, 8 runs en banda `functional`):**
  1. **Pérdida permanente de Martillos `Tsuchi`:** `sw10` pierde el martillo de Ol. 4 (`1/2`); `sw15` pierde los de Ol. 4 y 9 (`1/3`); `sw20` pierde los de Ol. 4, 9 y 14 (`1/4`), además de empezar con `0` cofres / `0` Kamon frente al **doble jefe (`Ō-oni + Karura`) + 8 Onis**, muriendo **2/2 veces en 2,07 min**.
  2. **Distorsión del Ranking:** Pese a morir en la propia oleada 20 con apenas `417` bajas en 2 minutos, `submitScore()` registra **Oleada 20** en el ranking igual que una partida completa desde la oleada 1.
  3. **Óptimo de farmeo roto en `sw5`:** Empezar en oleada 5 conserva los 4 martillos y multiplica **`×3,3` el oro/min (`273,6` vs `82,3 🪙/min`)** y **`×3,7` los cuernos/min (`10,49` vs `2,83 角/min`)**, haciendo obsoleto empezar en oleada 1 para farmear.
- **Solución propuesta:** (1) En `mtSkip`, asignar `G.hamSkip = Math.floor((S-1)/5)` para entregar todos los martillos de oleadas saltadas + `Math.floor((S-1)/3)` tiradas de `chRoll` (`DOGU` iniciales); (2) separar/etiquetar `RUN.sw > 1` en `submitScore` (solo `RUN.sw === 1` compite en Camino Puro, o columna `salida`).

### B-16 · MEDIO-ALTO (UI / Accesibilidad y Fuga de Overlay `#fjPick`): La tarjeta de arma del suelo solo escucha `pointerdown` (ignora `click`/teclado) y queda abierta encima/debajo de `#kgo` al terminar la oleada
- **Ubicación:** `index.html` L5861 (`u.addEventListener('pointerdown', ...)`) + L4221 (`openForge()` no llama a `fjNear(null)`) + L4102 (`updateWaves` suelta siempre un arma a `1,4 m` del jugador justo al acabar la oleada).
- **Evidencia empírica (Ronda 7A, `r7-floor-unlock.json`):** Al soltar el botín de fin de oleada junto al jugador, `#fjPick` se abre justo antes de `openForge()` y permanece `display: block` durante toda la fase de cartas/forja (`state: "forge"`), además de no responder a activación estándar `click` (teclado `Enter`/`Space` o lectores de pantalla).
- **Solución propuesta:** Llamar a `fjNear(null)` dentro de `openForge()` y escuchar `click` (o `pointerdown` + `click` con guard anti-doble disparo) en `#fjPick`.

### B-17 · MEDIO (Modo Asedio `SIEGE` — Pathfinding de Aliados Bots `Kenji, Aiko, Taro`): `botStep()` se queda clavado contra `pointBox` sin salto ni rodeo cuando quedan rezagados tras vencer a Karura
- **Ubicación:** `index.html` L7017 (`botStep`).
- **Evidencia empírica (Ronda 7A, `r7-siege.json` R1 en Oleada 3):** Tras ejecutar a Karura (`executions: 1`), los 3 bots aliados y la oleada quedaron bloqueados `79 min` simulados por 2 zombis tras el muro `[-12.3, 0, 8.2]`.

### B-18 · CRÍTICO PARA F3 (Rendimiento Móvil `412×915` con `CPUThrottling ×4` en Bosque de Cerezos `MAP=1`): Caída a **`9,1 FPS` medios (`5–15 FPS`)** frente a **`19,6 FPS`** en Ciudad (`MAP=0`)
- **Ubicación:** Geometría del Bosque (`655k` triángulos) + activación automática de postprocesado `SUMIE` (`WebGLRenderTarget` + `DepthTexture` pantalla completa en `getMap() === 1`).
- **Evidencia empírica (Rondas 7A y 9A):** Con `viewport 412×915`, `simSpeed 1` y `CPU ×4`, Ciudad rinde a **`19,6 FPS`** (`0,69×`) mientras Bosque cae un **`−53,6 %` hasta `9,1 FPS`** (`0,33×`).

### B-19 · ALTO (Física / Knockback Aéreo de `Kanabō:Oni-no-te`, `Nodachi` y Armas Pesadas): Enemigos lanzados por los aires aterrizan sobre tejados de `3,4–9,1 m` sin IA de bajada y bloquean el cierre de oleada
- **Ubicación:** `index.html` L1610–1638, L5144 (`oninote`: *«Los golpeados salen volando»*) y L3167–3169 (`forEdge` bloquea pasos al vacío cuando `P.y >= e.y - 1.5`).
- **Evidencia empírica (Ronda 8A):** En `Oni-no-te` Nv 5, **25 de 30 atascos (`83 %`)** fueron zombis catapultados a tejados (`y = 3,4–8,1 m`) y al borde `r = 38,8 m`; en `Nodachi` Nv 5 se registraron **59 enemigos en tejados (`y >= 2`)**.
- **Solución propuesta:** Si un enemigo terrestre (`!e.flyer && e.kind !== 'amanojaku'`) lleva `> 4 s` a `e.y > P.y + 1.8` sin moverse horizontalmente `> 1 m`, darle impulso hacia el borde orientado al jugador para que caiga a la calle (`startFall`).

### B-20 · MEDIO (UX / Primera Impresión en Producción `github.io`): Prota 3D (`pmodel`), Estilo Tinta (`ink`) y Números de Daño (`num`) siguen APAGADOS por defecto en la web publicada
- **Ubicación:** `index.html` L4373 (`pmodel: !/github\.io$/.test(location.hostname), ink: !/github\.io$/.test(location.hostname), num: !/github\.io$/.test(location.hostname)`).
- **Impacto:** Quien juega en la URL oficial de GitHub Pages entra sin el Rōnin 3D, sin tinta Sumi-e y sin números de daño/crítico visibles (restando gran parte del impacto visual de mejoras y críticos), a diferencia de `dev`/`localhost`.
- **Solución propuesta:** Activar `pmodel`, `ink` (por materiales, 0 pases extra) y `num` por defecto también en `github.io` en cuanto Daniel valide FPS en su Android, manteniendo `SUMIE` post-procesado solo en `quality === 2` o activación manual.

---

## 3. Matriz de Ejecución de 5 Horas (15 Rondas × Subagentes en `dev`)

- **Ronda 1 (En curso · 1A completado, 1B y 1C corriendo):** Baseline `fresh` de las 12 armas (3 subagentes paralelos × 4 armas cada uno, oleadas 1–20 en Ciudad).
- **Rondas 2–4:** Matriz de sinergias Kago (`Raijin`, `Kagutsuchi`, `Yuki-onna`, `Hachiman`, `Tsukuyomi`, `Benzaiten`, `Fūjin`, `Inari`, `Ofrendas planas`), Dúos, Fusiones `FUS` y estilos `Ryū` (`--style1 1 --styleLv 1..5`).
- **Rondas 5–7:** Bandas de poder del Árbol v2 (`early`, `mid`, `functional`, `max`), saltos de oleada (`道 Empezar en 5/10/15/20`) y distorsión de puntuación/economía.
- **Rondas 8–10:** Bosque de Cerezos (`MAP=1`), Prestigio (`威`), Retos `難` (`Viento`, `Hierro`, `Sangre`, y `難×3` combinados) hasta oleadas 25–40.
- **Rondas 11–12:** Fricción real de desbloqueo de armas del suelo (`WPU.need` 200–1.000 bajas), Asedio (`SIEGE`) y estrés de FPS móvil (`CPUThrottling ×4` en `412×915`).
- **Rondas 13–15:** Verificación cruzada de bugs reportados por subagentes, calibración matemática de curvas para la **2.ª Campaña por venir**, cierre de roadmap y sincronización en `dev`.

---

## 4. Bitácora Cronológica de Tandas y Telemetría Empírica

### Ronda 1A · Armas de Filo y Asta en Cuenta Limpia (`fresh`, 0 nodos del Árbol · Ciudad `MAP=0`)
- **Subagente:** `Playtester Armas A Espadas` (`flash`) · JSON: `scratch/r1-{katana,nito,odachi,naginata}.json` (8 partidas, 0 errores de consola/motor).

| Arma | Estado inicial (`WPU`) | Oleada media / máx | % ≥ Ol. 20 | Bajas medias | Oro medio | Oro/min (sin atasco) | Cuernos `角` | Esencia `霊` | Cofres | `SM.dmg` medio |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Katana** | Libre | 5.0 / 7 | 0 % | 329.5 | 215.5 | ~48.0* | 7.0 | 20.0 | 4.0 | 1.96 |
| **Nitō** | **Libre (¡trampa novato!)** | **4.0 / 4** | 0 % | **137.0** | **58.3** | **3.1–18** | **0.0** | 6.0 | 1.0 | **1.08** |
| **Ōdachi** | Bloqueada (`800` bajas) | **13.5 / 17** | 0 % | **3.406.5** | **914.7** | **59.0** | **24.25** | **39.0** | **14.5** | **2.37** |
| **Naginata** | Bloqueada (`300` bajas) | 7.0 / 10 | 0 % | 876.0 | 218.4 | ~38.0* | 4.0 | 6.5 | 5.5 | 2.07 |

- **Conclusiones clave de Ronda 1A:**
  1. **Trampa de primera partida con `Nitō`:** Pese a ser una de las 4 armas gratuitas de inicio, su `WBASE = 0.75` (`7.5` de daño en pantalla) y alcance corto (`1.5 m`) con crítico `Kaishin` que exige *8 golpes sin recibir daño* hace que en cuenta `fresh` caiga sistemáticamente en **oleada 4** con `0 角` ganados (`15×` menos oro por partida que `Ōdachi`).
  2. **`Ōdachi` domina el cuerpo a cuerpo pesado:** Su barrido de `2.7–3.0 m` y `WBASE = 1.4` limpia grupos enteros y permite llegar a **oleada 17** incluso con **0 nodos del Árbol**.
  3. **Muros reales en cuenta limpia (`fresh`):** **Oleada 10 (Karura)** mata a 2 de las 3 builds que llegan sin sinergia defensiva/fusión; **Oleada 15 (Ōmukade)** es una esponja de **321.6 s simulados (5m 21s)** que inflige **224 de daño acumulado** en la oleada y al morir **solo entrega +2 `魂` (confirmado B-02)**; **Oleada 16 (goteo de Onis `ONID`)** mete picos de `180 dmg` en `78 s` (`33 dmg` un solo `hopAir` de Oni).

### Ronda 1B · Armas de Impacto y Cadena en Cuenta Limpia (`fresh`, 0 nodos del Árbol · Ciudad `MAP=0`)
- **Subagente:** `Playtester Armas B Impacto Cadena` (`flash`) · JSON: `scratch/r1-{maza,tekko,kama,kusarigama}.json` (8 partidas, 0 errores de consola/motor, 0 fallos de HUD `412×915`).

| Arma | Estado inicial (`WPU`) | Oleada media / máx | % ≥ Ol. 20 | Bajas medias | Oro medio | Oro/min (hasta Ol. 14) | Cuernos `角` | Esencia `霊` | Cofres |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Kanabō (`maza`)** | Bloqueada (`200` bajas) | 8.5* / 13* (4 limpia) | 0 % | 711.0 | 206.3 | 28.8 | 11.0 | 11.5 | 5.5 |
| **Tekkō (`tekko`)** | Bloqueada (`600` bajas) | **5.0 / 5** | 0 % | **218.0** | **68.1** | **21.8** | **0.0** | 2.0 | 3.0 |
| **Kama (`kama`)** | Bloqueada (`400` bajas) | **12.5 / 18** | 0 % | **3.312.5** | **1.090.5** | **82.6** | **27.0** | **31.5** | **13.5** |
| **Kusarigama** | Bloqueada (`1.000` bajas) | **10.0 / 15** | 0 % | **2.404.5** | **826.2** | **86.6** | 15.5 | 21.0 | 9.5 |

- **Conclusiones clave de Ronda 1B:**
  1. **Hallazgo importantísimo frente al test estático de `armas-equilibrio.md`:** Contra muñecos quietos del Dojo, `Kama` parecía débil (~34–43 DPS), pero en **combate real con movimiento circular y procs Kago**, la altísima movilidad, baja recuperación (`0.23 s`) y crítico `×3` por la espalda convierten a **`Kama` (`1.090 🪙`, Ol. 18, `82.6 🪙/min`)** en un arma **top-tier empatada con `Kusarigama` (`86.6 🪙/min` hasta Ol. 14) y `Ōdachi`**.
  2. **Las armas de rango ultra-corto (`Tekkō` `1.55 m` y `Nitō` `1.50 m`) están severamente castigadas en `fresh`:** `Tekkō` murió **2/2 veces en Oleada 5 (`Ō-oni` `sweep` de `30 dmg`)** con **`0 角` ganados**, a pesar de exigir **600 bajas de suelo** para desbloquearse (`16×` menos oro por partida que `Kama`).
  3. **Cazado bug crítico `B-08` en `kgPickOni()`:** Vencer a un jefe sin daño permite pulsar varias veces durante `1,8 s`, drenando vida máxima o regalando niveles y **saltando oleadas enteras** por `setTimeout(()=>kgEndQueue(), 1800)` duplicados.

### Ronda 1C · Armas a Distancia y Talismán en Cuenta Limpia (`fresh`, 0 nodos del Árbol · Ciudad `MAP=0`)
- **Subagente:** `Playtester Armas C Distancia` (`flash`) · JSON: `scratch/r1-{yumi,tanegashima,shuriken,ofuda}.json` (8 partidas, 0 errores de consola/motor, 0 fallos de HUD `412×915`).

| Arma | Estado inicial (`WPU`) | Oleada media / máx | % ≥ Ol. 20 | Bajas medias (máx) | Oro/min (runs limpias) | Cuernos `角` | Esencia `霊` | Rareza / Afilado típico |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **Yumi** | Libre | 8.0 / 14 | 0 % | 2.185 (4.318) | 62.7 | 12.5 (25) | 23.0 (46) | Legendaria / Divina |
| **Tanegashima** | Libre | 11.0 / 13 | 0 % | 2.538 (3.850) | 52.5 | 19.5 (23) | 49.0 (72) | Legendaria / Divina |
| **Ofuda** | Bloqueada (`700` bajas) | **15.0 / 16** | 0 % | **3.049.5 (5.551)** | **71.0** | **25.0 (42)** | **67.5 (131)** | Legendaria / Buena |
| **Shuriken** | Bloqueada (`500` bajas) | *(re-ejecutando con fix de ráfaga `P.charge` en Ronda 3A)* | — | — | — | — | — | — |

- **Conclusiones clave de Ronda 1C:**
  1. **Demostración empírica del outlier multiplicativo de `Ofuda` (`OFU`):** En oleadas altas de horda pura (oleadas 13–14, ~665 bajas por oleada), **`Ofuda` Legendaria / Buena** (solo `+10 %` de afilado) limpió a **`12.0 bajas/s` (`55.2 s`)**, superando por **`1.6×` a `Yumi` Legendaria / Divina** (`7.6 bajas/s`, `87.5 s`) y por **`2.6×–3.2×` a `Tanegashima` Legendaria / Divina** (`3.7–4.5 bajas/s`, `150–183 s`). Además, en Legendaria su especial `Grulla` (`CRN.t[3] = Infinity`) otorga **vuelo infinito permanente** fuera del alcance de los enemigos terrestres.
  2. **Castigo excesivo de movilidad en `Tanegashima` (`SHOTSLOW = 0.35`, `spd = 5.4`):** Recibió **57 impactos / 989 de daño acumulado** en R1 frente a **21 impactos / 174 de daño** de `Yumi` R1 (**5,7× más daño recibido**), ya que cada disparo clava al jugador a `1.89 m/s` durante `0.25 s`.
  3. **Reconfirmado `B-08` (`kgPickOni`) en `Ofuda` R2:** Volvió a reproducirse el salto de oleadas 6→13 cuando se derrota al jefe de oleada 5 sin daño (lo que llevó a `hpMax = 40` y muerte instantánea contra Karura).

### Ronda 2C · Arquetipos `Benzaiten`, `Inari` y `Omiki/Ofrendas Planas` (`early`, 12 nodos · `katana + yumi`)
- **Subagente:** `Playtester Sinergias C Dioses` (`flash`) · JSON: `scratch/r2-{benzai,inari,flatofr}.json` (6 partidas, 0 errores de motor/consola).

| Estrategia | Oleada media / máx | Bajas medias | Oro medio | Oro/min | `魂` sobrantes | Hallazgo principal |
|---|---:|---:|---:|---:|---:|---|
| **`benzai` (Encanto)** | 5.0 / 5 | 240 | 138.6 | 39.7 | 41.5 | Falta de daño directo contra `Ō-oni` en Ol. 5 (`dmgMul 1.28`). |
| **`inari` (Velocidad/Almas)** | 5.0 / 5 | 392 | 160.1 | 25.1 | 61.5 | **0 cartas de Inari obtenidas**: vetado en `start` (L5047) y 1 solo santuario aleatorio en 2/3 de oleadas (`B-11`). |
| **`flat_ofr` (Foco en `Omiki` Nv 2–4)** | **7.0 / 7** | **532** | **522.5** | **74.0** | 67.5 | Subir pocos slots con `Omiki` supera al jefe de Ol. 5 (`dmgMul 1.85`), pero **choca con techo duro en Ol. 7** al no abrir Dúos/Fusiones/Legendarias. |

- **Conclusiones clave de Ronda 2C:**
  1. **Concentrar `Omiki` (subir bendición a Nv 3–4) > dispersar ranuras Nv 1 en oleadas 1–5**, pero sin Dúos/Fusiones la build muere por desgaste de horda en **oleada 7** (`17–24` golpes de zombis básicos).
  2. **Descubiertos `B-09`, `B-10` y `B-11`:** Spawns de zombis en los pisos altos de la Pagoda (`[39, 13, -1]`) cuando `P.y > 2.5` + generación infinita de `yokaiT`/`spiderT` con `waveQueue = 0` + dados `🎲` que no cambian el Kami del santuario.

### Ronda 2A · Arquetipos `Raijin`, `Kagutsuchi` y `Yuki-onna` (`early`, 12 nodos · `katana + yumi`)
- **Subagente:** `Playtester Armas A Espadas` (`flash`) · JSON: `scratch/r2-{raijin,kagu,yuki}.json` (6 partidas, 0 errores de motor/consola).

| Estrategia | Oleada media / máx | Bajas medias | Tiempo Ol. 5 (`Ō-oni`) | Oro medio | Oro/min (limpio) | Sinergias logradas | Desenlace |
|---|---:|---:|---:|---:|---:|---|---|
| **`raijin` (Rayo en cadena)** | 8.0 / 9 | 899.0 | 67.2 s | 509.8 | **80.2** | `raika` (Dúo), `hyogetsu` (Fusión) | Muere en Ol. 7 (`tengu`) y Ol. 9 (`zombie`). |
| **`kagu` (Quemadura DoT)** | 8.5 / 9 | 1.107.0 | **34.4 s** | 570.9 | 50.3 | `shinpo: kagu` (R1), `shinpo: raijin` + `gekko` (R2) | Derrite jefes rápido (`26.8 s` en R2), cae en Ol. 8–9 por falta de CC. |
| **`yuki` (Escarcha / Congelación)** | **11.0 / 14+** | **2.663.5 (4.451)** | 118.2 s | **1.555.5** | ~78* | `hyogetsu` + `shinpo: yuki` + 4 `Henge` (R1) | **0 muertes en 2 runs**; única de la tanda en superar **Karura (Ol. 10)** con `SM.dmg 7.08`. |

- **Conclusiones clave de Ronda 2A:**
  1. **El control de masas (`Yuki-onna` −15 % vel/pila → congelación `×2` daño + `Cosecha de invierno` ejecución en área al 15 %) domina la supervivencia media-tardía:** Mientras `Raijin` y `Kagutsuchi` puros mueren en oleadas 7–9 al verse rodeados en banda `early`, `Yuki-onna` no murió ni una sola vez y superó a `Karura`.
  2. **`Kagutsuchi` es el mejor mata-jefes temprano:** Reduce el TTK del `Ō-oni` de oleada 5 a la mitad (`34.4 s` vs `67.2 s` de Raijin y `118.2 s` de Yuki).

### Ronda 2B · Arquetipos `Hachiman`, `Tsukuyomi` y `Fūjin` (`early`, 12 nodos · `katana + yumi`)
- **Subagente:** `Playtester Armas B Impacto Cadena` (`flash`) · JSON: `scratch/r2-{hachi,tsuku,fujin}.json` (6 partidas, 0 errores de consola/motor).

| Estrategia | Oleada media / máx | Bajas medias | Tiempos Jefes (Ol. 5 / 10 / 15) | Oro/min | Sinergias clave y hallazgos |
|---|---:|---:|---|---:|---|
| **`hachi` (Herida % daño acum.)** | **11.0 / 18+** | **3.236.5 (6.322)** | **65.1 s / 38.9 s / 58.2 s** | **82.3** | Fusión **`chibana`** (robo de vida `+1 HP/golpe`) + 5 `Henge`: **destrozó a Ōmukade en 58 s** (vs `321 s` sin Hachiman). |
| **`tsuku` (Marca crítica `×3/×4`)** | 8.0 / 11 | 1.308.5 (2.401) | 156.0 s / 60.0 s / — | 72.1 | Fusión `maboroshi` + `shinpo: tsuku` (`SM.dmg 7.81`); murió en Ol. 11 por tick letal de veneno (`B-12`). |
| **`fujin` (Empuje y colisión)** | 7.5 / 9 | 825.0 | 87.4 s (con Fūjin) / — / — | 34.0–50.7 | **El Kami más flojo en jefes (`+76 %` más lento en Ol. 5)** y su empuje `×2` mete zombis contra fachadas/fuera de `TOWN.R` (`B-13`). |

- **Conclusiones clave de Ronda 2B:**
  1. **Polarización extrema por curación en Fusiones (`chibana`, `ketsugetsu`, `kekkyo`):** Las 3 fusiones con `heal: 1` curan hasta `~170 HP/min` sin coste, haciendo casi inmortal cualquier build rápida, mientras que las otras 25 fusiones tienen `0` sostén.
  2. **`Hachiman` es el rey absoluto del escalado contra jefes tardíos** (su explosión del `30 %` del daño acumulado derrite a `Karura` en `38.9 s` y a `Ōmukade` en `58.2 s`), mientras que **`Fūjin` queda rezagado** porque los jefes apenas sufren choque contra muros/otros enemigos.
  3. **Cazados `B-12` (Veneno letal sin defensa que causó el 75 % de las muertes de la tanda) y `B-13` (zombi empujado a `[39, 0, 19.8]` fuera de la valla `TOWN.R`).**

### Ronda 4A · Bandas de Poder del Árbol v2 (`mid` vs `functional` vs `max` · `katana + yumi` · Ol. 1→25)
- **Subagente:** `Playtester Sinergias C Dioses` (`flash`) · JSON: `scratch/r4-band-{mid,functional,max}.json` (6 partidas, `engineErrs: 0`).

| Banda de Cuenta | Meta-poder inicial (Ol. 1) | Oleada máx (muertes reales) | Bajas máx | Oro/min limpio | `角 Tsuno`/min | `霊 Rei`/min | Horas reales para completar Árbol v2 |
|---|---|---|---|---:|---:|---:|---|
| **`mid` (~32 nodos, 8.5k 🪙)** | `SM.dmg ~1.6`, `HP ~136` | **Ol. 23** (1 muerte Ol. 5 / 1 viva Ol. 23) | **10.292** | **173.6** (`3.34 h`) | **8.02** (`0.86 h`) | **1.62** (`4.80 h`) | **Cuello de botella: `霊 Rei` (`4,8 h`)** |
| **`functional` (~48 nodos, 24k 🪙)** | `SM.dmg ~2.4`, `HP ~168` | **0 muertes** (cortadas en Ol. 8–12 por atascos de Ciudad) | 3.212 | ~160* | ~5.0* | **3.26** (`2.39 h`) | **~3,5–4,5 h** efectivas sin atascos |
| **`max` (60/60 nodos + `Ryū` Nv 5)** | **`SM.dmg 3.99` (`+299 %`), `HP 176`** | **0 muertes** (`272/272 HP` y **`SM.dmg 20.60`** en Ol. 11) | 2.410 | **164.1** (`3.53 h`) | **8.34** (`0.83 h`) | **3.01** (`2.59 h`) | Sobran cientos de `角` desde la 1.ª hora |

- **Conclusiones clave de Ronda 4A (Hallazgos de Economía y Inflación de Meta-Poder):**
  1. **Desequilibrio `5,5×` entre Grifos de Recursos (`角 Tsuno` vs `霊 Rei`):** El Árbol v2 pide **más Esencia (`467 霊`) que Cuernos (`413 角`)**, pero a partir de la oleada 16 el goteo continuo de Onis (`ONID`: 15–20 Onis por oleada) + campeones (`0.5 角` al `25 %`) + jefes (`8 角`) inyecta **`8.0–8.3 角/min`** (completando los `413 角` en solo **50–52 minutos**), mientras que `yokaiT` solo genera 1 Yokai cada `16–28 s` (`1.6–3.0 霊/min`, tardando **hasta 4,8 horas**). Resultado: el jugador acumula **cientos de Cuernos `角` inútiles** mucho antes de terminar Oro y Esencia.
  2. **Inflación excesiva de poder permanente en Banda `max` (`+299 %` en Oleada 1 → `×20.6` en Oleada 11):** Mientras la literatura de diseño roguelike recomienda acotar el poder permanente puro a `+15 %..+35 %` (y dar el resto como opciones horizontales), una cuenta `max` empieza la **Oleada 1 con `SM.dmg = 3.988`**, mata al **Ō-oni de Oleada 5 en `21,9 s` con `0` daño recibido**, y alcanza **`SM.dmg = 20.596` y `272 HP` en Oleada 11**. Las oleadas 1 a 14 se vuelven un trámite sin riesgo para veteranos.

### Ronda 3A · Re-test de `Shuriken` (`fresh`) + Estilos `Ryū` Nv 5 (`Niten`, `Te`, `Muramasa`, `Abe` en `early`)
- **Subagente:** `Playtester Armas C Distancia` (`flash`) · JSON: `scratch/r3-{shuriken-fresh,ryu-niten,ryu-te,ryu-muramasa,ryu-abe}.json` (10 partidas, `engineErrs: 0`).
- **Hallazgos clave:**
  1. **`Shuriken` (`fresh` corregido):** Oleada media **11.0 / máx 13**, **2.565 bajas medias (`4.029` en R2 con `Legendaria / Divina`)**, `39.9–56.4 🪙/min`. Su `SHOTSLOW = 0.95` la hace muy ágil y equilibrada en la banda media junto a `Yumi`.
  2. **`Nitō + Niten Nv 5` NO rescata a `Nitō`:** Muere **2/2 veces en Oleada 8** (`743` bajas medias) pese a llevar el estilo al máximo y arma `Legendaria / Letal`. Confirma que `WBASE.nito = 0.75` necesita subida base directa.
  3. **`Tekkō + Te Nv 5` mejora mucho respecto a básico:** Sube de morir en Ol. 5 a llegar a **Ol. 12 (`3.020` bajas, `29` esquivas perfectas, `1` ejecución)** gracias al `+6 %` de velocidad acumulable por golpe del combo de 6 pasos.
  4. **`Katana + Muramasa Nv 5` (`+40 %` daño, `−20 HP`):** **0 muertes** en 2 runs (`45.0 s/oleada` en R2); la curación de `Sed` compensa de sobra el `−20 HP`.
  5. **Trampa anti-sinérgica en `Ofuda + Abe Nv 5`:** Al pegar sellos (`abeStick` pone `p.boomR = 0`), **anula la explosión inmediata en área (`0.8 × SM.dmg`)** de los talismanes básicos si el jugador juega a toques rápidos sin cargar `ward`, bajando su techo de `5.551` bajas (Ol. 16 en `fresh`) a `1.580` bajas (Ol. 10 en `early`).

### Ronda 5A · Saltos de Oleada (`道 Empezar en 5 / 10 / 15 / 20` en `functional` · `katana + yumi`)
- **Subagente:** `Playtester Armas A Espadas` (`flash`) · JSON: `scratch/r5-skip-w{5,10,15,20}.json` (8 partidas, `engineErrs: 0`).
- **Hallazgos clave (`B-15`):**
  - **`Empezar en 5` rompe la eficiencia de farmeo:** `273.6 🪙/min` (`×3.3` vs Ol. 1), `10.49 角/min` (`×3.7`) y conserva los 3–4 martillos `Tsuchi`.
  - **`Empezar en 10 / 15 / 20` pierde 1, 2 y 3 Martillos `Tsuchi` respectivamente** y arranca con `0` cofres: en `sw15` aún sobrevive hasta Ol. 18–21 (`165.6 🪙/min`), pero en **`sw20` muere el 100 % de las veces en 2,07 min** contra el doble jefe, subiendo aun así «Oleada 20» al ranking global.

### Ronda 6A · Endgame Extremo: Bosque de Cerezos (`MAP=1`) + Prestigio (`威`) + Triple Reto (`難×3`, `nan=7`)
- **Subagente:** `Playtester Armas B Impacto Cadena` (`flash`) · JSON: `scratch/r6-forest-{func,pres-max,pres-nan7}.json` (6 partidas, `engineErrs: 0`, `0 oneShots`).

| Configuración Endgame (`kusarigama + ofuda`) | Oleada máx | Muertes | Jefes dobles `Ō-oni + Karura` (Ol. 10 / 15 / 20 / 25) | `🪙 Oro`/min (limpio) | `角`/min | `霊`/min | `桜 Pétalos`/min |
|---|---:|---:|---|---:|---:|---:|---:|
| **Bosque base (`functional`)** | 16* | **0 / 2** | 67.8 s / 54.4 s / — / — | 1.154 | 41.5 | 16.9 | **5.08** |
| **Bosque + Prestigio (`max`)** | **26*** | **0 / 2** | **38.2 s / 45.8 s / 40.0 s / 32.6 s** | **5.447** | **196.6** | **59.4** | **25.90** |
| **Bosque + Prestigio + `難×3` (`max`, `nan=7`)** | 18* | **0 / 2** | **31.0–113 s / 36.7 s / — / —** | **7.446** | **202.3** | **73.1** | **24.44** |

- **Conclusiones demoledoras de Ronda 6A (El porqué de la 2.ª Campaña):**
  1. **Colapso total de la dificultad y de la economía en el Endgame actual:** Incluso activando **Bosque + Prestigio + los 3 Retos `難` simultáneos** (`×7.02` vida enemiga, `+25 %` velocidad, `0` cura entre oleadas y **doble jefe cada 5 oleadas**), una cuenta `max` tuvo **0 % de muertes y terminó todas las oleadas al 100 % de vida (`295–405 HP`)**, matando a la pareja `Ō-oni + Karura` de Oleada 25 en **32,6 segundos** (`SM.dmg = 33.03`).
  2. **Hiperinflación de recursos en Bosque + Prestigio + `難×3`:** A **`7.446 🪙/min` y `25,9 桜/min`**, los **`110 桜` totales que pide todo el Árbol v2 se farmean en `4,2 minutos` (media partida)**, y el equivalente a los `34.775 🪙` del árbol entero cae en **`4,7 minutos`**, dejando decenas de miles de recursos muertos sin ningún sumidero ni reto superior.
  3. **Cazado softlock crítico `B-14` (`50 %` de las partidas del Bosque congeladas):** En 3 de las 6 partidas, un `oni` con `S.raid = true` apareció a **`16–20 m` de altura sobre la copa de un cerezo** (`groundAt(x, 30, z)`), bloqueando para siempre el cierre de la oleada.

### Ronda 7A · Desbloqueo del Suelo (`#fjPick`), Modo Asedio (`SIEGE`) y Rendimiento Móvil (`CPU ×4`, `412×915`)
- **Subagente:** `Playtester Sinergias C Dioses` (`flash`) · JSON: `scratch/r7-{floor-unlock,siege,mobile-fps}.json`.
- **Hallazgos clave:**
  1. **Cazado `B-16` en `#fjPick`** (solo escucha `pointerdown` y se queda abierto durante `state === 'forge'`); corregido el driver en `playtest-bot.mjs` para medir la tasa exacta de `WPS` en Ronda 9A.
  2. **Modo Asedio (`r7-siege.json`):** Karura en Oleada 3 (`BOSS_EVERY = 3`) actúa como muro duro en `early` (aniquiló a los 3 aliados y al jugador en R2; en R1 el jugador logró **ejecutarla `忍殺`**, pero 2 zombis tras `[-12.3, 0, 8.2]` bloquearon a los bots aliados — **`B-17`**). Economía limpia en W1–W2: `~73 🪙/min`, en línea con partida normal.
  3. **Estrés Móvil `CPU ×4` en Bosque (`r7-mobile-fps.json`):** **`9,1 FPS` medios** (`5–15 FPS`, `219` muestras) y arranque de `~30 s` (`B-18`). Se lanza comparativa en Ciudad (`MAP=0`) con `CPU ×4` en Ronda 9A para aislar el peso de los `655k` triángulos + `SUMIE` automático del Bosque.

### Ronda 9A · Tasa Real de Desbloqueo `WPU` (`4.500` bajas) y Comparativa FPS Móvil `CPU ×4` Ciudad vs Bosque
- **Subagente:** `Playtester Sinergias C Dioses` (`flash`) · JSON: `scratch/r9-{floor-unlock-fixed,mobile-fps-city}.json`.
- **Hallazgos clave:**
  1. **Cuello de botella «Problema del Coleccionista de Cupones» en `WPU` (`4.500` bajas de suelo):**
     - Cuando cae un arma bloqueada, la velocidad pura de progreso es buena (**`50,9–78,7 bajas/min`**, ej. `maza` 200/200 desbloqueada en 1 partida de Ol. 7).
     - **El problema real es el `5,0 %` de probabilidad por drop (`0.60 / 12` en `fjDropWeapon`, `index.html:5787`):** En 3 partidas completas (`21 min`), **5 de las 8 armas bloqueadas (`kama`, `shuriken`, `tekko`, `odachi`, `kusarigama`) cayeron `0` veces**. Cuando al jugador solo le faltan las 2 últimas armas (`odachi 800`, `kusarigama 1.000`), el `90 %` de los drops de arma del suelo son inútiles para desbloquear, inflando un desbloqueo de `1,5 h` de combate a **`3–5 horas` frustrantes dependientes del azar**.
  2. **Aislado el cuello de botella de FPS Móvil (`CPU ×4`, `412×915`, `1×`):**
     - **Ciudad (`MAP=0`):** **`19,6 FPS` medios** (`13–36 FPS` en combate, velocidad `0,69×`).
     - **Bosque (`MAP=1`):** **`9,1 FPS` medios** (`5–15 FPS` en combate, velocidad `0,33×`).
     - **Conclusión técnica para F3 / 2.ª Campaña:** El Bosque (`655k` triángulos + activación forzosa de `SUMIE` post-procesado con `DepthTexture`) **recorta a menos de la mitad (`−53,6 %`) los FPS en móvil** respecto a la Ciudad. En dispositivos de gama media/baja (`quality <= 1`), `SUMIE` post-procesado NO debe encenderse automáticamente al entrar al Bosque y los cerezos lejanos necesitan LOD / recorte de distancia.

### Ronda 8A · Estilos `Ryū` Nv 5 Parte 1 (`Oni-no-te`, `Tomoe`, `Kusari-kama`, `Nodachi` en `early`)
- **Subagente:** `Playtester Armas A Espadas` (`flash`) · JSON: `scratch/r8-ryu-{oninote,tomoe,kusarikama,nodachi}.json` (8 partidas, `engineErrs: 0`).

| Arma + Estilo `Ryū` Nv 5 (`early`) | vs Básico (`fresh`) | Oleada media / máx | Bajas medias (máx) | Oro/min | Diagnóstico de Diseño |
|---|---|---:|---:|---:|---|
| **`Kanabō: Oni-no-te`** | **Peor** (`6.0` vs `8.5`) | 6.0 / 7 | 373 (506) | 41.0 | **Catapulta enemigos a tejados (`25/30` atascos a `y=3.4–8.1 m`, `B-19`)** y su lentitud expone en melee. |
| **`Naginata: Tomoe`** | Neutro (`+12 %` oro/min) | 7.5 / 10 | 945 (1.667) | 66.2 | Mejora modesta; los remolinos fijos ayudan poco contra `Ō-oni` / `Karura`. |
| **`Kama: Kusari-kama`** | **Regresión fuerte** (`6.0` vs `12.5`) | 6.0 / 8 | 442 (735) | 4.9–35 | Sustituir el 3.er corte rápido por `ck` (lanzar cadena y **traer enemigos encima tuyo**) rompe la seguridad de *circle-strafe* de la Kama. |
| **`Ōdachi: Nodachi`** | **Dominante (`S+`)** (`17.0` vs `13.5`) | **17.0 / 20** | **5.805 (7.497)** | **84.0** | **0 muertes en 2 runs (`209/209 HP` en Ol. 20)**; su `+30 %` de alcance barre media pantalla. |

### Ronda 8C · Curva de Habilidad Humana en Táctil (`novice 20 %` vs `medium 55 %` esquiva en `fresh` y `mid`)
- **Subagente:** `Playtester Armas C Distancia` (`flash`) · JSON: `scratch/r8-skill-{novice,medium}-{fresh,mid}.json` (8 partidas, `0 oneShots`, `0` errores).

| Perfil (`skill / band`) | Oleada media / máx | Bajas medias | Oro medio por partida | ¿Compra nodos del Árbol tras 1.ª muerte? | Hallazgo clave de Supervivencia |
|---|---:|---:|---:|---|---|
| **`novice / fresh`** | 10.5 / 15 | 2.538 | **989 🪙** (`158 🪙` al morir en Ol. 6) | **Sí: 3–4 nodos** (`30–50 🪙` c/u) | R2 sacó `hyotan` (`Calabaza`) y **superó Ol. 15 con 0 muertes**. |
| **`medium / fresh`** | 8.0 / 11 | 1.261 | **425 🪙** (`133 🪙` al morir en Ol. 5) | **Sí: 3 nodos** | R2 no sacó curación y murió en Ol. 5 contra `Ō-oni` (`sweep 30 dmg`). |
| **`novice / mid`** | **16.5 / 19** | **6.183** | **6.570 🪙** | Sobrado | Con `hyotan` + árbol `mid`, **aguantó 83 golpes (`1.400 dmg`) acabando a `305/305 HP`**. |
| **`medium / mid`** | 9.0 / 12 | 1.731 | **1.441 🪙** | Sobrado | Sin `hyotan`, cayó en Ol. 6 (`zombie`) y Ol. 12 (veneno `B-12`). |

- **Conclusiones clave de Ronda 8C:**
  1. **Economía de fracaso inicial (`Failure Economy`) bien calibrada con Katana (`133–159 🪙` = 3–4 mejoras en 1.ª partida):** El único agujero de primera sesión es elegir `Nitō` (`58 🪙`).
  2. **Polarización binaria por `hyotan` (`Calabaza`, único `DOGU` de regeneración `0.3–1.5 HP/s = 18–90 HP/min`):** Sacar `hyotan` en los primeros cofres importa **más que triplicar la habilidad de esquiva del jugador (`20 % → 55 %`)**. Sin `hyotan` ni fusión vampírica, el desgaste y el veneno (`B-12`) matan en Ol. 6–12; con `hyotan` Nv 4–5 un novato absorbe `1.400` de daño sin morir. **Propuesta 2.ª Campaña:** bajar `hyotan` de `0.3 → 0.18 HP/s` por nivel y repartir micro-sostén activo en el combate (orbes de arroz/cura al romper postura `幹` o al matar campeones `祟`, premiando jugar agresivo y no quedarse corriendo en círculos esperando regeneración pasiva).

### Ronda 11A · Simulación Monte-Carlo (`10.000` Partidas `v1.8` vs `2.ª Campaña`) + Suite `verify-all.mjs` en `dev`
- **Subagente:** `Playtester Armas C Distancia` (`flash`) · JSON: `scratch/r11-montecarlo.json`.
- **Verificación E2E de Herramientas (`verify-all.mjs`):** **100 % VERDE (`0` errores en `index.html`, `editor.html` PC+móvil, `modelo.html` y `shaders.html` sobre Three.js `0.172.0`, `37/37` audios CC0, `GORE_B` `instant_ash` a 300 zombis).**
- **Validación Matemática (`10.000` iteraciones):**
  1. **Desbloqueo de las 8 Armas (`WPU`):** En `v1.8` exige **`224` drops P50 / `362` drops P99 (`3,79 h` P50 / `6,11 h` P99)**. Con la fórmula de **2.ª Campaña** (`×3` peso a armas bloqueadas + escalera `2.650` bajas + compra opcional de planos), cae a **`77` drops P50 / `99` P99 (`1,31 h` P50 / `1,68 h` P99)**, eliminando la cola de mala suerte de 6 horas.
  2. **Umbrales enteros `Hits-to-Kill` (`HTK`):** Subir `WBASE.nito` `0.75 → 0.92` recorta `1–4` golpes por zombi en Ol. 15–30 empatándola con `Kama`/`Kusarigama`; subir `WBASE.tekko` `1.0 → 1.12` cruza el umbral crítico de **`3 → 2` golpes en Ol. 10** y **`4 → 3` en Ol. 15**; acotar `Ofuda` a `×3.2` (`×4.6` en `Shin'uchi`) devuelve un `HTK` sano de `2–3` ráfagas en Ol. 20–30.
  3. **Convergencia de Recursos del Árbol v2:** Con `drip 0.5 → 0.25 角`, `boss 8 → 5 角` y `yokai var 2 → 3 霊`, las tres monedas principales convergen en **`3,1–3,8 horas` (`🪙 3,51 h`, `霊 3,87 h`, `角 ~3,05 h`)**.

### Ronda 8B · Estilos `Ryū` Nv 5 Parte 2 (`Gyokko`, `Heki`, `Teppō-tai`, `Fūma` en `early`) — Completados los 12 Estilos
- **Subagente:** `Playtester Armas B Impacto Cadena` (`flash`) · JSON: `scratch/r8-ryu-{gyokko,heki,teppotai,fuma}.json` (8 partidas, `engineErrs: 0`).

| Arma + Estilo `Ryū` Nv 5 (`early`) | vs Básico (`fresh`) | Oleada media / máx | Bajas medias (máx) | Oro/min | Diagnóstico de Diseño |
|---|---|---:|---:|---:|---|
| **`Yumi: Heki`** | **Dominante (`S+`)** (`18.0` vs `8.0`) | **18.0 / 20 ✔** | **6.536 (7.764)** | **137.3** | **Superó la Oleada 20 en `140 s` reales (`0` muertes)**: Nv 5 *«atraviesa muros»* limpia hordas en línea y mata rezagados tras casas. |
| **`Kusarigama: Gyokko`** | Mejora fuerte en jefes | 10.5 / 11* | 2.072 (2.414) | 31.4* | Parte a la mitad el TTK de jefes (`Ol. 5: 21.4 s`, `Ol. 10: 47.5 s`). |
| **`Tanegashima: Teppō-tai`** | Más segura (`0` muertes) | 10.5 / 13* | 2.372 (3.717) | 44.7 | Los 4 tiradores bajan Ol. 5 de `401 s → 28–76 s`, pero sigue sufriendo contra obstáculos. |
| **`Shuriken: Fūma`** | **Regresión severa (`D`)** (`3.5` vs `11.0`) | **3.5 / 6*** | **185.5 (360)** | **2.1** | Limitar a **1 solo shuriken activo (`fumaG()`) sin rebotes** hunde el DPS más de un `85 %` respecto al Shuriken base. |

### Ronda 12A · Auditoría Profunda de Forja (`Piedra de los Dioses / Extraña / Acero`), Muro Exponencial de Cofres `CH.need(n)` y Pactos `CURSE`
- **Subagente:** `Playtester Armas C Distancia` (`flash`) · JSON: `scratch/r12-{forge-chests,odachi-ofuda-forest}.json` (`10.000` simulaciones + 2 runs reales en Bosque).
- **Hallazgos cuantitativos clave:**
  1. **Castigo frustrante en `Piedra de los dioses` (`kami`, 50/50 sin `pity`):** Para subir de `Letal → Divina` exige hasta **`30` usos (`23` piedras) en P90** y **`86` usos en P99**. Con 1 piedra antes de un jefe, el **`44,9 %` de los jugadores EMPEORA su arma `Letal`** (verificado en vivo en `r12-odachi-ofuda-forest` R2: el `Ōdachi` cayó de `Letal` a `Afilada` en Ol. 12).
  2. **Inutilidad tardía del Acero (`FJ.steelGain` decae con `1 + 0.1*(w-1)`):** Subir `Épica → Legendaria` pide `14` aceros en Ol. 1, pero **`33` aceros en Ol. 15** y **`40` aceros en Ol. 20**, volviendo irrelevante fundir armas a mitad de partida.
  3. **Desbalance interno de `Piedra extraña` (`extrana`):** `Vampírica` (`12,5 %`) cura **`4 HP/s = 240 HP/min`** (`2,67×` más que `Calabaza` Nv 5 + `+20 %` daño), eclipsando al resto de resultados (`0.74×` a `1.96×` EHP).
  4. **Doble defecto en Cofres `CH.need(n) = round(30 * 1.25^n)` y Homogeneización `5/5 Henge`:**
     - En cuenta `fresh`, `1.25^n` choca contra un muro imposible en el **cofre 17–21** (`2.602` bajas para 1 cofre = **12 oleadas enteras**, y `24.234` en el cofre 31).
     - En cuenta `mid/max` (con `Cofre dorado ×3` + `Doble` + `Atajo`), en ambas runs del Bosque se alcanzaron **LAS 5 TRANSFORMACIONES `HENGE` A LA VEZ (`5/5`) YA EN LA OLEADA 14**, destruyendo la identidad de build (todas las partidas medias/altas acaban siendo el mismo híbrido Oni+Tengu+Zorro+Dragón+Ninja).
  5. **Asimetría en Pactos de Shinigami (`CURSE`):** `+50 % zombis` y `Campeones ×2` son **falsas maldiciones** que regalan **`+50 %..+79 %` más oro, almas, cofres y `+22–46 角`** además del `BOON`, mientras `+30 % velocidad` y `Sin curación` dan `0 %` de botín extra.

### Ronda 10A · Retorno Económico (ROI) de Retos `難` Individuales (`nan 0 / 1 / 2` en `mid` · `kusarigama + yumi`)
- **JSON:** `scratch/r10-{nan0,nan1-viento,nan2-hierro}.json` (`6` runs, `0` errores de consola/motor).
- **Resultados:**
  - `nan 0` (sin reto, `×1.0`): **`131,4 🪙/min`** (`4.217 🪙`, `115,8 角`, `74,8 霊`, `32,1 min`).
  - `nan 1` (`Viento`, `+25 %` vel, `×1.3`): **`86,2 🪙/min`** (`4.972 🪙`, `169,3 角`, `67,6 霊`, `57,7 min`).
  - `nan 2` (`Hierro`, `+50 %` vida, `×1.4`): **`91,7 🪙/min`** (`5.908 🪙`, `181,7 角`, `80,2 霊`, `64,5 min`).
- **Conclusión:** Confirmado que **`Reto del Hierro` (`+50 %` vida enemiga por `+40 %` botín)** y `Viento` en cuentas `mid` **NO compensan en oro/minuto** (dan más oro bruto por partida pero alargan `1,8×–2,0×` la duración), reforzando la necesidad de sustituir los multiplicadores planos por **Contratos de Calamidad `災 (1–10)`** con recompensas exclusivas (sellos por arma, cosméticos de tinta y multiplicador real de `桜`/`霊`).

### Ronda 10B · Integridad de `Guardar → page.reload() → Continuar` y Auditoría Móvil `412×915`
- **Script / JSON:** `scratch/verify-reload-ui.mjs` → `scratch/r10-reload-ui.json`.
- **Resultados:**
  1. **`Guardar y Continuar` con recarga real (`time` reseteado a `0`):** **100 % ÍNTEGRO.** `gold` (`140,75`), `total` (`390,75`), `META.r` (`t:2.5, r:4`), `tama` (`36`), `wpn`, `slots`, `chQ` (`[0,0,0]`) se restauraron sin duplicación ni pérdida; los 3 cofres de `chQ` reaparecieron en la Oleada 5 y `EV.last` se reseteó correctamente.
  2. **Auditoría táctil `412×915` (Árbol 8 pestañas, Info, Códice, Ajustes Gráficos/Sonido/Controles, Armería + Retos):** **`0` desbordes horizontales, `0` botones cortados, `0` errores de consola.** Única mejora menor: los `<input type="range">` (`h = 26 px`) y `<input type="color">` (`30×28 px`) en Ajustes conviene subirlos a `36–40 px` para mayor comodidad en pulgar Android.
