# Plan Maestro · «2.ª Campaña por venir» y Reforma Integral de Progresión, Balanceo y Mejoras Visuales

- **Proyecto:** Stick Rōnin 3D (`index.html`, survivor hack-and-slash de oleadas, Android táctil + PC)
- **Base auditada:** Rama `dev` (`006c01c`, alineada con el lanzamiento reciente de `v1.8`)
- **Restricciones sagradas de dirección (Daniel, 8 dic 2026):**
  1. **Survivor hack-and-slash de oleadas** dentro de `index.html` (sin recrear jamás el descartado Modo Historia ni juegos aparte).
  2. **Menos botones:** cero botones táctiles nuevos en el HUD de combate. Toda la profundidad nueva entra por decisiones entre oleadas, objetivos espaciales en la arena (pisar/golpear), mutaciones automáticas de ataques y lectura visual Sumi-e.
  3. **Estética Sumi-e / tinta japonesa:** papel washi, negro carbón, rojo bermellón y oro kintsugi; **visual antes que texto**.

---

## 1. Veredicto de Salud del Balance en `v1.8` (`dev`) — Metodología `balance-check`

> **VEREDICTO GLOBAL ACTUAL (`v1.8` / `006c01c`):** **`CRITICAL ISSUES`** en integración del jefe de oleada 15 (`Ōmukade`) y bloqueo UI de `kgPickOni`, y **`CONCERNS`** severos en experiencia de primera partida (`Nitō`/`Tekkō` vs `Ōdachi`/`Kama`/`Kusarigama`), fricción de desbloqueo de armas (`4.500` bajas de suelo), ausencia de sumideros post-Árbol v2 y falta de evolución visual progresiva del Rōnin/armas.

### 1.1 Hallazgos críticos ya demostrados en código y playtest real (`Ronda 1`)
1. **Ruptura del bucle de recompensas en Oleada 15 (`Ōmukade`):**
   - No desbloquea estilos `Ryū` ni suelta `Kamon` de jefe (`index.html:4796`), solo da `2 魂` en lugar de `20 魂` antes de la tienda (`L4782`), ignora el nodo `Matajefes` (`L4554`), carece de logro `印` para `komu` (`L5623`/`L5580`), no tiene armadura ni fases de jefe (`L4837`/`L4842`), y **muere ejecutado de golpe** al 18–20 % de vida con `Guadaña` y `Llama negra` pese a indicar *«(jefes no)»* (`L5228`/`L5013`).
2. **Bug crítico `kgPickOni()` (`¡Jefe sin un rasguño!`, `index.html:5265`):**
   - Falta `KGO.dataset.done = '1'` durante los `1,8 s` de transición: permite múltiples toques que drenan `-25` de vida máxima por toque o regalan niveles infinitos y **saltan oleadas enteras** cuando los `setTimeout` diferidos llaman a `kgEndQueue()` en mitad de partida.
3. **Atascos de fin de oleada en Ciudad (`index.html:3199`):**
   - Los últimos zombis (`waveQueue = 0`) a cota `0` detrás de manzanas de `machiya` quedan presionando perpendicularmente la pared sin deslizamiento tangencial, alargando artificialmente el cierre de oleada.
4. **Brecha `15×` en primera partida (`Cuenta limpia / Fresh`):**
   - Un jugador nuevo que elige `Nitō` (arma gratuita inicial, `WBASE = 0.75`, alcance `1.5 m`) muere en **oleada 4** con `58 🪙` y `0 角`. Con `Tekkō` (`600` bajas para desbloquear) muere 2/2 veces en **oleada 5 (`Ō-oni`)** con `68 🪙` y `0 角`. En cambio, `Kama` (`1.090 🪙`, Ol. 18), `Ōdachi` (`915 🪙`, Ol. 17) y `Kusarigama` (`826 🪙`, Ol. 15) multiplican por **12×–18×** la ganancia de oro por partida en la misma cuenta sin árbol.

---

## 2. Arquitectura de «2.ª Campaña por venir» (Continuación del Contenido Post-`v1.8`)

En los mejores survivors del género (*Vampire Survivors*, *Brotato*, *Halls of Torment*, *Deep Rock Galactic: Survivor*), la **2.ª Campaña** no consiste en inflar `HP × 10` hasta convertir el juego en una calculadora estática, sino en **abrir nuevos actos/biomas con reglas espaciales propias, contratos de dificultad modulares (Pactos de Ascensión), objetivos vivos dentro de la oleada y evoluciones de armas que transforman visual y mecánicamente la partida**.

### 2.1 Estructura en 3 Nuevos Biomas / Actos de Supervivencia (Oleadas con identidad mecánica)
*(Todo dentro de `index.html`, reutilizando el sistema modular de mapas JSON/piezas que ya lee el motor).*

1. **Mapa 3 · Puerto Fantasma de Dan-no-ura (`壇ノ浦` — Marea y Niebla Yokai):**
   - **Geometría táctil:** Muelles de madera, barcos encallados conectados por planchas rompibles y puntos de gancho en mástiles.
   - **Regla viva del mapa:** Cada 5 oleadas sube la **Marea Carmesí** inundando la cota `0` (ralentiza un 20 % y electrifica charcos de Raijin, premiando combatir sobre cubiertas, puentes y mástiles con el gancho).
   - **Nuevos enemigos y Jefe (Oleada 15/20):** Cangrejos acorazados `Heikegani` (bloquean de frente, vulnerables por flanco/salto) y Jefe **Umibōzu / Gashadokuro Marino** (coloso que emerge del agua golpeando cubiertas con avisos `危` de barrido y manos clavadas a las que romper postura `幹 → 殺`).
2. **Mapa 4 · Fragua Volcánica del Monte Hiei (`比叡` — Ceniza y Acero Vivo):**
   - **Geometría táctil:** Terrazas de basalto, canales de escoria incandescente (empujar enemigos dentro con Fūjin/Kanabō los incinera al instante: el entorno como arma) y yunques ancestrales.
   - **Regla viva del mapa:** Menas volcánicas explosivas que al romperse sueltan ondas de fuego + doble acero `⛓`.
   - **Nuevos enemigos y Jefe:** Monjes herreros corruptos y Jefe **Shuten-dōji** (rey de los Onis con 2 fases reales: maza de hierro → calabaza de sake ígneo).
3. **Mapa 5 / Final de la 2.ª Campaña · Eclipse en el Santuario Roto (`蝕` — Arena Cambiante de los 8 Kami):**
   - **Desbloqueo:** Superar la oleada 20 en Bosque, Puerto y Fragua.
   - **Regla viva:** Cada 5 oleadas un Kami corrupto altera el clima del mapa (tormenta de rayos, ventisca que congela el suelo, lluvia de pétalos explosivos) y culmina en la **Oleada 25: Yamata-no-Orochi** (hidra/serpiente multicabeza que aprovecha y amplía la tecnología multi-segmento ya construida en `src/engine/worm-boss.js`).

### 2.2 Objetivos Espaciales Intra-Oleada («Micro-misiones sin botones nuevos»)
Para romper la monotonía de «correr en círculos esperando a que baje `waveQueue`» (lección clave de *DRG: Survivor* y *Halls of Torment*):
- **Campanas Malditas (`鐘`):** Aparecen 1 vez cada 3–4 oleadas. Si el jugador las golpea 3 veces, despierta una mini-escolta de campeones `祟` pero al limpiarlos suelta un **Cofre Carmesí** o **Piedra de los Dioses** garantizada (riesgo voluntario dentro de la partida).
- **Círculos de Purificación (`祓`):** Un sello de tinta en el suelo durante `12 s`; mantenerse peleando dentro llena el sello y otorga una **mejora inmediata de Omiki** o cura +25 HP sin pausar el ritmo.
- **Cacería del Mensajero Tanuki / Kitsune Dorado:** Yokai escurridizo que huye por tejados durante `15 s` (incentiva usar el **gancho** y el parkour en mitad de la horda para derribarlo y ganar lluvia de `🪙` + `角/霊`).

### 2.3 Escalera de Contratos «Sello de Calamidad» (`災` — Sustituto moderno del Prestigio plano)
En lugar de un único interruptor `威 Prestigio` que solo multiplica vida `×1.8`, sustituir/expandir la fila de Retos `難` por una **Tabla de Contratos `災` (Niveles 1 a 10, estilo *Hades Pact of Punishment*)**:
- El jugador activa sellos concretos que cambian **comportamientos**, no solo vida esponja (p. ej. *Jefes con escolta*, *Avisos `危` un 20 % más rápidos*, *Doble jefe en oleada 15 y 20*, *Tienda del Tanuki usurera*, *Maldición de ceniza*).
- Cada nivel de Calamidad superado por arma otorga un **Sello Dorado por Arma** visible en la Armería y desbloquea tintas cosméticas / auras del Rōnin.
- **Separación justa del Ranking:** Etiquetar en el marcador online si la partida salió desde **Oleada 1 (Camino Puro)** o con **Salto `道`** (`sw5..sw20`), cerrando la distorsión actual de `submitScore`.

---

## 3. Reforma del Sistema de Mejoras (Mecánica + Transformación Visual Sumi-e)

### 3.1 Mejoras Visuales Progresivas («Ver tu poder sin leer texto»)
Actualmente en `v1.8`, un Rōnin en Oleada 1 con Katana Común Normal se ve **casi idéntico** a un Rōnin en Oleada 22 con Katana Legendaria Divina + 5 objetos `DOGU` + Bendición Nv 4 (solo cambia el color uniforme `trMat.uniforms.uE` si hay dios en `kiri`). Proponemos **4 capas visuales de bajo coste GPU (0 draw calls extra o shaders existentes)**:

1. **Evolución Visual de las Armas 3D por Rareza y Afilado (`WT[t].g` + `trMat`):**
   - **Común → Rara → Épica → Legendaria:** Borde de tinta y guardamano/`tsuba` con vetas **kintsugi doradas** (`Legendaria`), estela de corte un **+35 % más ancha** con doble trazo caligráfico (núcleo blanco incandescente + borde del color del Kami + salpicaduras secas de pincel `かすれ kasure` al final del arco).
   - **Afilado `Terrorífica (魔)`:** Humo negro-púrpura goteando de la hoja y vibración sutil del filo en reposo.
   - **Afilado `Divina (聖)`:** Halo de papel dorado/bermellón y destello en forma de cruz Sumi-e al completar el último golpe del combo (`Kaishin`).
2. **Despertar del Arma (`真打 Shin'uchi` — Evolución Suprema estilo *Vampire Survivors*):**
   - Cuando un arma alcanza **Legendaria (`★★★`) + 2 Martillos `Tsuchi` (o Estilo `Ryū` activo + Fusión `合`)**, el arma **evoluciona de nombre, silueta y ataque final** (ej.: *Katana → Muramasa Despierta*, cuyo 3.er tajo deja una grieta de tinta roja en el suelo; *Yumi → Arco Celestial*, cuyas flechas dejan plumas explosivas; *Kanabō → Pilar del Rey Oni*). Esto da a cada partida un **objetivo aspiracional claro a mitad de run (oleadas 12–16)**.
3. **Mutación Visual del Rōnin por `Henge` y `DOGU`:**
   - **Transformaciones `HENGE` (`鬼 Oni`, `狗 Tengu`, `狐 Zorro`, `龍 Dragón`, `忍 Ninja`):** Añadir piezas geométricas procedurales ultraligeras ancladas a huesos de `ZMP` (`head` / `spine`): **cuernos bermellón** en `Oni`, **máscara/alas de tinta en planeo** en `Tengu`, **orejas y doble cola de fuego** en `Zorro`, **bigotes/corona de jade** en `Dragón`, **bufanda doble negra con estela de humo** en `Ninja`.
   - **Bufanda reactiva al progreso (`scarf` / `drawRibbon`):** La bufanda roja del Rōnin se alarga ligeramente y gana partículas de brasas/pétalos/chispas según la Fusión `FUS` dominante.
4. **Tarjetas de Mejora (`#kgo`) con Previsualización Visual de Impacto (Cero muros de texto):**
   - **Indicador de Umbral de Golpes (`Hits-to-Kill`):** En vez de mostrar solo `+50 %`, mostrar visualmente con iconos de calavera/barra si la mejora reduce los golpes para matar al zombi estándar de la oleada actual (`3 golpes → 2 golpes ⚡`) o añade efecto de estado.
   - ** Sello visual de Sinergia Cercana:** Resaltar con borde de pincel dorado pulsante las cartas que te dejan a **1 paso de Fusión `合` o Legendaria `★`**, con mini-diagrama `⚡Nv2 + 🔥Nv1 → 🔥Nv2 = ☄ PLASMA`.
   - **Forja más jugosa y rápida:** Botón de un toque *«Fundir y Afilar óptimo»* desbloqueable en la rama `鍛 Forja` para veteranos en oleadas altas, evitando 10 toques repetitivos de juntar areniscas entre oleadas 15–30.

### 3.2 Reforma Mecánica del Balance y la Economía (En calibración con Rondas 2–14)
1. **Rescate de Armas de Alcance Corto (`Nitō`, `Tekkō`) y Desbloqueo `WPU`:**
   - Subir `WBASE.nito` de `0.75 → 0.92` (o hacer que su `Kaishin` pida *6 golpes seguidos* y no se pierda por daño bloqueado/esquivado) y dar a `Tekkō` micro-avance (`lunge`) con reducción de daño del `25 %` durante el uppercut/agarre frente a barridos de jefe.
   - **Reforma de `WPU` (Desbloqueo de armas):** Bajar la escalera `200..1.000` (`4.500` bajas totales dependiendo del azar del suelo) a **`100..450` bajas O permitir comprar el plano del arma en la Armería con `🪙 + 角/霊`**, eliminando la frustración de esperar a que caiga una `Kusarigama` del suelo durante horas.
2. **Normalización del Escalado Multiplicativo de `Ofuda` (`OFU`):**
   - Limitar el apilamiento cuádruple (`talismanes × área × daño × cadencia` = `×7.5` en Legendaria Divina frente a `×1.8–2.1` del resto de armas) moviendo parte del número extra de talismanes a su evolución `真打` / martillo `renju`.
3. **Sumidero Infinito Post-Árbol (`Altar de Ofrendas / Forja Ancestral`):**
   - Una vez completados nodos o sobrando `印` (`+72 印` sobrantes hoy), `🪙`, `角`, `霊`, `桜`: abrir el **Santuario de Kintsugi** en el Árbol v2 para:
     - **Templado Maestro por Arma** (rangos infinitos con rendimiento decreciente suave `+0,5 %` o cosméticos de tinta dorada/negra/carmesí por arma).
     - **Bendición Inicial Elegida (`Omamori`):** Gastar excedentes de `角 / 霊 / 桜` antes de una partida de alta Calamidad para sintonizar qué Kami aparece en la Oleada 1.

---

## 4. Rebalanceo Matemático de los 8 Kami, 28 Fusiones, Veneno y Santuarios (`Rondas 1–2`)

Los 42 runs completados en Rondas 1 y 2 sobre `dev` muestran una brecha muy clara entre los dioses que escalan con la vida/daño tardío o controlan masas y los que pierden utilidad contra jefes o quedan bloqueados por la economía de santuarios:

### 4.1 Tabla de Reajuste de los 8 Kami y Santuarios `Hokora`

| Kami / Sistema | Estado empírico en `v1.8` (`dev`) | Cambio exacto propuesto para la 2.ª Campaña |
|---|---|---|
| **Yuki-onna (`雪`)** | **Tier S** (0 muertes en `early`, supera Karura). Congelación `×2` + explosión al `15 %` de vida (`Cosecha de invierno`). | Mantener identidad de control; añadir enfriamiento interno (`ICD = 3,5 s`) por enemigo tras descongelarse para evitar *perma-freeze* en oleadas largas. |
| **Hachiman (`武`)** | **Tier S** (`82,3 🪙/min`, mata a Karura en `38,9 s` y a Ōmukade en `58,2 s` gracias al `30 %` de daño acumulado). | Saludable como rey anti-jefes; poner tope suave por explosión individual frente a jefes (`máx. 12 %` de `maxHp` del jefe por detonación, incluso con `Juramento de guerra`) para no trivializar jefes de la 2.ª Campaña. |
| **Raijin (`雷`)** | **Tier A** (`80,2 🪙/min`, excelente limpieza temprana, decae contra jefes solitarios). | Si el rayo no encuentra un 2.º objetivo vivo en `5 m` (combate 1v1 contra jefe), rebota una segunda vez sobre el propio jefe al `45 %` de daño (*Sobrecarga focalizada*). |
| **Kagutsuchi (`炎`)** | **Tier A** (mejor TTK en Ol. 5: `34,4 s`), pero sin control defensivo cae en Ol. 8–9. | Con `5/5` pilas de quemadura, el enemigo sufre *Humo Cegador* (`−15 %` precisión/alcance de ataque cuerpo a cuerpo), dándole una micro-capa defensiva coherente. |
| **Tsukuyomi (`月`)** | **Tier B** (`72,1 🪙/min`, buen techo con crítico `×3/×4`, lento en Ol. 1–5). | Al consumirse una `Marca lunar`, suelta una media luna cortante de `2,2 m` (`35 %` del golpe) para que no sufra contra enjambres de minis. |
| **Fūjin (`風`)** | **Tier C** (`+76 %` más lento contra jefes y empuja zombis fuera de `TOWN.R`). | Si un enemigo empujado **es inmune al empuje o es jefe**, recibe directamente **`+65 %` de daño de impacto de vacío** (convierte el empuje fallido en DPS anti-jefe), más `mapPull` obligatorio dentro de `TOWN.R`. |
| **Benzaiten (`弁`)** | **Tier C** (muere en Ol. 5; `Encanto` no afecta a jefes). | Contra jefes (inmunes a pelear a tu lado), `Encanto` aplica *Discordia*: **`−20 %` velocidad de animación de ataque y `+20 %` daño de postura `幹`**. |
| **Inari (`狐`)** | **Tier C** (`0` cartas conseguidas en 2 runs dedicadas: vetado en Ol. 1 y bloqueado por santuario único). | Permitir a Inari en Ol. 1 rediseñando `Zarpa rápida` como **`+25 %` velocidad de ataque y cada 4.º golpe lanza un fuego de zorro**, para que sea viable desde el minuto cero. |
| **Fusiones con `heal: 1` (`chibana`, `ketsugetsu`, `kekkyo`)** | Curan `~170 HP/min` (`1 HP` cada `0,35 s`), eclipsando a las otras 25 fusiones. | Cambiar `heal: 1` por golpe plano (`ICD 0,35 s`) a **`+2 HP` cada `8` impactos con tope de `6 HP/s`**, y añadir micro-escudo o robo de almas/postura a las fusiones ofensivas sin sostén. |
| **Santuarios `Hokora` y Dados `🎲`** | `B-11`: aparecen en tejados de `5–19 m`, 1 solo Kami en 2/3 de oleadas y `🎲` no cambia de Kami. | **Siempre 2 santuarios en suelo transitable** (`y < 1` o terraza conectada) y hacer que pulsar **`🎲 Dados` cambie también el Kami oferente** (priorizando dioses que abran Dúo o Fusión). |
| **Veneno `毒` (`psTick`)** | `B-12`: causó el **75 % de las muertes** en `early` ignorando `SM.def` y forzando `P.inv = 0`. | El veneno **respeta `SM.def`**, hacer **dash acorta `0,8 s`** la duración restante (sacudirse el ácido) y **nunca mata por debajo de `1 HP`** (deja al jugador en umbral crítico, obligando a que un golpe real te remate). |

---

## 5. Especificación Técnica del Nuevo Sistema Visual de Mejoras (0 Botones Nuevos · Presupuesto Móvil)

Para que cada mejora **se sienta y se vea en pantalla** en un móvil Android de `412×915` sin subir llamadas de dibujo (`draw calls`):

1. **Shader de Estela Caligráfica Evolutiva (`trMat` en `index.html:6416`):**
   - Añadir 2 `uniforms` ligeros a `trMat`: `uRarity` (`0..3`) y `uAfi` (`0..6`).
   - `uRarity >= 2` (Épica/Legendaria): ensancha el arco `1.15× / 1.35×` y modula el borde con ruido de cerdas secas (`kasure`) + chispas doradas kintsugi en `uRarity == 3`.
   - `uAfi == 5` (`Terrorífica`): borde interior negro-violeta pulsante; `uAfi == 6` (`Divina`): filo interior blanco cálido con ribete dorado `#ffd23a`.
2. **Tintado y Vetas Kintsugi en Armas equipadas (`WT[t].g`):**
   - Cada malla de arma en `WT` ajusta su `emissive` / `rim` según `rar` y `afi` al llamar a `updWUI()` / `fjApply()` (coste `0` por fotograma, solo cambia al forjar o cambiar de arma).
3. **Insignias 3D de Transformación `Henge` sobre el Rōnin (`kgDrawPlayer(J)`):**
   - Aprovechar `kgDrawPlayer(J)` (que ya recibe las 12 articulaciones `J` en mundo en `index.html:6385`) para dibujar con el batch existente de primitivas `limb`/`gp`:
     - `鬼 Oni`: par de cuernos rojos curvos desde `J[0]` (cabeza).
     - `狗 Tengu`: alas de trazos de tinta negra desde `J[2]` (pecho) al saltar/planear.
     - `狐 Zorro`: orejas triangulares ámbar en `J[0]` y estela doble en `J[3]` (cadera).
     - `龍 Dragón`: orbes de jade orbitando `J[2]` que se encienden cuando faltan `<= 3` bajas para el aliento de fuego.
     - `忍 Ninja`: estela de sombra tinta tras `J[1]–J[3]` cuando vas a espalda descubierta.
4. **Tarjetas `#kgo` con Lectura Instantánea («Golpes para matar» y «Ruta de Fusión»):**
   - En `kgCardHTML`, calcular `hitsBefore` vs `hitsAfter` contra `KG.zhp(wave)` con el arma actual: si baja un entero (ej. `3 → 2 golpes`), pintar chip bermellón `⚔ −1 GOLPE POR ZOMBI`.
   - Si una carta sube un Kami a `Nv 2` cuando ya tienes otro Kami a `Nv 2`, mostrar chip dorado `合 ¡DESBLOQUEA FUSIÓN EN LA SIGUIENTE OLEADA!`.

---

## 6. Auditoría Económica Empírica (Grifos, Sumideros, Saltos `道` y Endgame)

Las Rondas 4A, 5A, 6A y 9A midieron en Chrome real las tasas de ganancia por minuto de los 5 recursos del Árbol v2 (`34.775 🪙`, `413 角`, `467 霊`, `110 桜`, `172 印` de `244 印` posibles) y las `4.500` bajas de desbloqueo de armas (`WPU`):

| Etapa / Modo | `🪙 Oro`/min | `角 Cuernos`/min | `霊 Esencia`/min | `桜 Pétalos`/min | Diagnóstico de Equilibrio Económico |
|---|---:|---:|---:|---:|---|
| **Cuenta Nueva (`fresh`, Ol. 1–7)** | `18–82` (Nitō `18`, Tekkō `22`, Kama `82`) | `0.0–2.1` | `0.6–3.1` | `0` | **Brecha `15×` entre armas iniciales** y **`0 角`** si mueres antes de Ol. 5 (`Nitō`/`Tekkō`). |
| **Media Cuenta (`mid`, Ol. 1–23)** | `173.6` (`3,34 h` árbol) | **`8.02` (`0,86 h` árbol)** | **`1.62` (`4,80 h` árbol)** | `0` | **Desajuste `5,5×` `角` vs `霊`:** `ONID` (15–20 Onis/oleada desde Ol. 16) inunda de `角` en **52 min**, mientras `霊` tarda **4,8 h**. |
| **Salto `道 Empezar en 5` (`functional`)** | **`273.6` (`×3.3` vs Ol. 1)** | **`10.49` (`×3.7`)** | `6.20` (`×1.9`) | `0` | **Rompe el farmeo desde Ol. 1** (conserva los 4 martillos `Tsuchi`), mientras `sw10/15/20` **pierden 1–3 martillos** y `sw20` muere 2/2 veces pero **sube Ol. 20 al ranking** (`B-15`). |
| **Endgame (`Bosque + Prestigio + 難×3`, `max`)** | **`7.446`** (árbol entero en `4,7 min`) | **`202.3`** | **`73.1`** | **`24.4–25.9`** (`110 桜` en **`4,2 min`**) | **Hiperinflación total y `0 %` muertes:** todos los pétalos `桜` del juego se completan en **media partida**, dejando miles de recursos sin sumidero. |

### Correcciones Económicas Exactas para la 2.ª Campaña
1. **Reequilibrar Grifos `角` vs `霊` y Costes del Árbol v2:**
   - Bajar `mtKill` de Onis de marcha `ONID` (`drip`) de `0.5 角 → 0.25 角` y subir Yokais con variante de `2 霊 → 3 霊` (igualando ambos tiempos de completado a **~2,8–3,2 horas**).
2. **Arreglar `WPU` (Problema del Coleccionista de Cupones al `5 %` por drop):**
   - Ponderar `fjDropWeapon` para que las armas **aún bloqueadas (`!wpOK(t)`) pesen `×3`** en el suelo, y permitir **desbloquear el plano en la Armería pagando `250–900 🪙 + 5–15 角/霊`** como vía determinista alternativa.
3. **Altar de Kintsugi (Sumidero Infinito Post-Árbol para los `+72 印` y miles de `🪙/角/霊/桜`):**
   - **Ofrenda `Omamori` pre-partida** (`15 角` o `15 霊` o `10 桜`): elige el Kami garantizado de tu primer santuario.
   - **Templado Kintsugi por Arma** (niveles de maestría prestigiosa con coste creciente para desbloquear skins de tinta dorada/carmesí/obsidiana y sellos del códice, sin inflar `SM.dmg` en Oleada 1).
4. **Techo de Poder Permanente en Oleada 1 (`Meta-Power Cap`):**
   - Convertir parte del `+299 %` inicial (`SM.dmg = 3.99` en Ol. 1 de cuentas `max`) en **escalado intra-partida** (p. ej. `Herencia II` da un Yunque Dorado en Ol. 6 en vez de regalar arma Épica ya en Ol. 1), para que las oleadas 1–10 conserven tensión o se jueguen bajo **Contratos de Calamidad `災`**.

---

## 7. Auditoría de Estilos `Ryū` y Rendimiento Móvil `CPU ×4` (`Rondas 3A, 7A, 8A, 9A`)

- **Revisión urgente de Estilos `Ryū` regresivos:** 4 estilos a Nv 5 rinden igual o **peor** que el arma básica `Kihon`:
  - `Kama: Kusari-kama` (cae de Ol. 18 a Ol. 8: atraer enemigos a quemarropa rompe la evasión de la Kama → añadir **aturdimiento de `1,2 s` + invulnerabilidad breve `0,25 s`** al tirar de la cadena).
  - `Ofuda: Abe` (cae de `5.551` a `1.580` bajas en juego a toques porque `abeStick` anula `p.boomR = 0` → conservar un `35 %` de estallido inmediato al pegar cada sello).
  - `Kanabō: Oni-no-te` (`83 %` de enemigos atascados en tejados `y = 3,4–8,1 m` al salir volando → limitar altura máxima `vy` del lanzamiento y añadir caída automática de tejados `B-19`).
  - `Nitō: Niten` (muere 2/2 en Ol. 8 → necesita que `WBASE.nito` suba de `0.75 → 0.92` y que el corte en cruz salga en el 3.er paso).
- **Presupuesto Móvil F3 / 2.ª Campaña (`412×915`, `CPU ×4`):**
  - Ciudad rinde a **`19,6 FPS`** frente a **`9,1 FPS`** del Bosque (`−53,6 %`). Regla obligatoria para los **Biomas 3, 4 y 5 de la 2.ª Campaña**: presupuesto máximo de **`< 180k` triángulos visibles** con *frustum/distance culling* agresivo y **NO forzar `SUMIE` post-procesado con `DepthTexture`** cuando `quality <= 1` (usar solo `KGFX.ink` por materiales, que cuesta `0` pases extra de framebuffer).

---

## 8. Reforma de Forja, Cofres `CH.need`, Límite de `Henge`, Pactos y Resumen de Bugs `B-01..B-20` (`Rondas 8–12`)

1. **Forja sin castigo destructivo (`Piedra de los dioses`, Acero y `Piedra extraña`):**
   - **`Piedra de los dioses` (`kami`):** Sustituir el retroceso 50/50 sin `pity` (que empeora el `44,9 %` de las armas `Letal` con 1 piedra y exige `23` piedras en P90) por **Pity Kintsugi**: `50 % → Divina`; si falla, **mantiene `Letal`** y acumula `+20 %` de probabilidad divina en esa arma (máximo 3 piedras garantizan `Divina`).
   - **Acero (`FJ.steelGain`):** Eliminar la penalización por oleada `(1 + 0.1*(w-1))` que disparaba el coste a `33–40` aceros en Ol. 15–20, y permitir gastar acero sobrante con armas Legendarias en **Templado de Combate** (`+2 %` daño por cada 3 aceros, tope `+12 %`).
   - **`Piedra extraña` (`extrana`):** Reequilibrar `Vampírica` (`4 HP/s = 240 HP/min` hoy) a `1 HP` cada `0,6 s` (`100 HP/min` máx.) para que no eclipse al resto de efectos.
2. **Cofres `CH.need(n)`, Identidad de `Henge` y Sostén Repartido:**
   - Cambiar `round(30 * 1.25^n)` (muro de `2.602` bajas en el cofre 21 y `24.234` en el 31) por curva híbrida suave **`round(30 + 18*n + 4*n^1.65)`**.
   - **Tope de `2 Henge` simultáneos por partida** (1 Principal + 1 Secundario; completar un 3.er set evoluciona el Principal a `大変 Dai-Henge`), evitando que el 100 % de las partidas medias/altas sean clones `5/5 Henge` en la oleada 14.
   - Bajar `hyotan` (`Calabaza`) de `0.3 → 0.18 HP/s` por nivel y repartir micro-curas activas al romper postura `幹` o abatir campeones `祟`, eliminando la dependencia binaria del RNG de `hyotan` (Ronda 8C).
3. **Pactos de Shinigami (`CURSE`) y Retos `難`:**
   - En `CURSE`: añadir `+25 %` botín de almas a `fast` y `noheal` para igualar el incentivo con `horde` y `champ` (que ya regalan `+50 %..+79 %` oro/almas).
   - En `難`: evolucionar los 3 interruptores hacia los **Contratos de Calamidad `災 (1–10)`** con recompensas cosméticas/sellos por arma, resolviendo que `Hierro` (`+50 %` vida por `+40 %` botín) reduzca el oro/min real en banda `mid`.
4. **Catálogo Completo de 20 Bugs y Hallazgos Verificados en `dev` (`v1.8`):**
   - **Críticos (`6`):** `B-01` (Ōmukade no desbloquea `Ryū` ni suelta `Kamon`), `B-02` (Ōmukade da `+2 魂` en vez de `+20 魂`), `B-08` (`kgPickOni` permite múltiples toques y **salta oleadas enteras**), `B-14` (Onis de incursión aparecen a `16–20 m` sobre copas de cerezos en el Bosque, **50 % de softlock**), `B-15` (`mtSkip` pierde 1–3 martillos `Tsuchi` y permite subir Ol. 20 al ranking en 2 min), `B-18` (Bosque `9,1 FPS` vs Ciudad `19,6 FPS` en móvil `CPU ×4`).
   - **Altos (`8`):** `B-03` (`Guadaña`/`Llama negra` ejecutan a Ōmukade pese a *«(jefes no)»*), `B-04` (`komu` sin logro `印`), `B-05` (`Matajefes` ignora a Ōmukade), `B-07` (zombis bloqueados perpendicularmente contra `machiya`), `B-09` (`yokaiT`/`spiderT` infinitos con `waveQueue = 0`), `B-10` (zombis en pisos de la Pagoda `y = 13 m`), `B-12` (veneno ignora `SM.def` y fuerza `P.inv = 0`), `B-13` (zombis saltan la `valla` de `1,1 m` fuera del mapa), `B-19` (enemigos catapultados a tejados por `Oni-no-te`/`Nodachi` sin IA de bajada).
   - **Medios / UX (`5`):** `B-06` (Ōmukade sin armadura/fases/kikenSp), `B-11` (santuarios `Hokora` en tejados y `🎲 Dados` no cambia de Kami), `B-16` (`#fjPick` sin `click` y queda abierto en `forge`), `B-17` (bots aliados de Asedio sin rodeo de muros), `B-20` (`pmodel`/`ink`/`num` apagados por defecto en `github.io` + sliders de `26 px` en Ajustes).
   - **Verificado sano (`0` errores):** `Guardar → page.reload() → Continuar` 100 % íntegro; `verify-all.mjs` 100 % verde en `index.html`, `editor.html`, `modelo.html` y `shaders.html`; `0` desbordes en `412×915`.

*(Evidencia completa run por run y tablas en `02-DOCS/raw/worklog/2026-12-14-playtest-5h-campana2.md`).*
