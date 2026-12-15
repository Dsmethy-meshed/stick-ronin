/* ============================================================================
   Stick Rōnin 3D · Fuente de verdad del Roadmap y Estado Multi-Agente
   ----------------------------------------------------------------------------
   REGLA PARA TODOS LOS AGENTES:
   - Este archivo alimenta directamente `roadmap.html` (funciona en local file://,
     servidor local y GitHub Pages sin CORS).
   - DIRECCIÓN (8 dic 2026, Daniel): Stick Rōnin es un SURVIVOR HACK-AND-SLASH.
     El Modo Historia se descartó y se quitó del juego; sus ideas útiles
     (postura/ejecución, avisos 危, game feel por niveles) se reciclan en la Arena.
     Todo se construye dentro de `index.html` reutilizando lo que ya existe.
   - Al terminar cualquier tarea o sesión, actualiza:
       1) `meta.updatedAt`, `meta.updatedBy`, `meta.activePhaseId`, `meta.summary`
       2) `handoff` (qué se hizo, qué NO se hizo, avisos y siguiente paso exacto)
       3) `status` de las tareas y fases (`done` | `in_progress` | `pending` | `blocked`)
       4) Añade una entrada arriba del todo en `agentLog`
   - Mantén sincronizado `02-DOCS/wiki/gdd/handoff.md`.
   ============================================================================ */

window.ROADMAP_DATA = {
  meta: {
    project: "Stick Rōnin 3D",
    direction: "Survivor hack-and-slash de oleadas (stickmans, armas japonesas, tinta sumi-e)",
    baseline: "v1.8 publicada en main (13 dic 2026): todo lo que había en dev",
    engine: "Three.js 0.172.0 Web (index.html + Sumi-e + Blender + Editor)",
    updatedAt: "2026-12-15 20:10",
    updatedBy: "Claude Code — C2 completa en dev: Eclipse y Yamata-no-Orochi",
    activePhaseId: "f1-combate",
    summary:
      "Survivor hack-and-slash de oleadas (v1.8 publicada en main; pruebas y plan nuevo en dev). Completada auditoría autónoma multi-agente de 5h sobre dev (>100 partidas reales en Chrome headless + 20.000 simulaciones Monte-Carlo): catalogados 20 bugs/hallazgos (B-01..B-20) y diseñada la nueva fase C2 «2.ª Campaña por venir» (rebalanceo empírico, mejoras visuales Sumi-e, 3 nuevos biomas, Contratos de Calamidad 災 y Altar Kintsugi)."
  },

  handoff: {
    whereWeLeftOff:
      "Campaña 2 completa en dev (c2-1 a c2-10): fallos, equilibrio, dioses, poder visible, despertar de armas, objetivos, Puerto Fantasma (cangrejo, Umibōzu), Fragua volcánica (Shuten-dōji), Eclipse (clima, Yamata-no-Orochi), calamidad y altar. main sigue en v1.8.1.",
    nextExactStep:
      "1) Daniel prueba en el móvil Puerto, Fragua, Eclipse y despertar (dojo o enlace de dev). 2) Pulir lo que diga. 3) Publicar en main como v1.9 solo cuando Daniel lo apruebe.",
    builtNow: [
    { date: "2026-12-15", agent: "Claude Code", summary: "Campaña 2: despertar de armas (12 evoluciones), Fragua volcánica con Shuten-dōji, Puerto Fantasma con cangrejo y Umibōzu, calamidad y altar, poder visible. Todo en dev con pruebas en verde." },
    { date: "2026-12-14", agent: "Antigravity (Gemini)", summary: "Auditoría multi-agente de 5h en dev + bot Playwright (tests/e2e/playtest-bot.mjs) + catálogo de 20 bugs (B-01..B-20) + Plan Maestro «2.ª Campaña por venir» (02-DOCS/wiki/planes/segunda-campana.md y fase C2 en roadmap-data.js)." },
    { date: "2026-12-10", agent: "Claude Code", summary: "Mesa AR 卓 (Meta Quest 3): el mapa como diorama sobre tu mesa en realidad mixta (WebXR immersive-ar), jugado con los mandos del Quest; HUD y menús en la mesa; engine/xr-table.js (SRXR)." },
    { date: "2026-12-10", agent: "Claude Code", summary: "Lobo 狼 (okami) como enemigo: manadas de 2-3 desde la oleada 6 que te rodean y saltan a morder de uno en uno con aviso 危; modelo ZMW, pose procedural con agazapado, salto y mordisco (IK con polos), muerte de lado con ceniza y botón en el dojo." },
    { date: "2026-12-10", agent: "Claude Code", summary: "Hero VFX 墨: SRVFX sobre EffekseerForWebGL 1.80.8 (local, MIT), 10 efectos Sumi-e (ejemplos CC0 recoloreados) en 忍殺, 体幹, 避, Raijin, especiales, Henge, cofres, remates 危 y muertes de jefe; dentro del destino de SUMIE." },
    { date: "2026-12-09", agent: "Claude Code", summary: "Menas en las paredes de las terrazas, sin baliza, acumulables entre oleadas (tope 10) y con botín variado." },
    { date: "2026-12-09", agent: "Claude Code", summary: "Ciudad: terrazas deformadas (roca e ishigaki), suelo con textura y losas, 13 objetos pequeños de Blender repartidos por el pueblo." },
      "Árbol del rōnin v2: 7 ramas y 60 nodos, 5 recursos (🪙 角 霊 桜 印), 58 logros que dan 印, bestiario (enemigos que se desbloquean y se pueden apagar; zombis nuevos 爆 Bakudan y 狂 Kyō), salida en las oleadas 5/10/15/20 y retos 難 en la armería",
      "Dash con 2 cargas tras el especial en LANZAR y 3 puntos encima (rojo especial, blancos dash)",
      "Esquiva perfecta 避: devuelve una carga y destello",
      "Avisos 危 con zona roja (círculo, cono o línea) en los ataques fuertes de onis, Ō-oni y Karura (PERIL)",
      "Postura 体幹 en Ō-oni y Karura (barra amarilla bajo su vida): rota, aturdido 3,2 s y el siguiente golpe es la ejecución 忍殺 (18 % de su vida)",
      "Cofres 箱 cada CH.need(n) bajas (barra 箱 en el marcador; dorado con 3 al matar un jefe): 10 objetos 道具 nivel 1-5, 6 huecos; parejas a nivel 3 = Henge",
      "Árbol del rōnin: 4.ª rama 宝 Tesoro (Olfato, Equipaje, Cofre dorado, Alforja, Atajo)",
      "Dificultad desde la oleada 10 (KG.late): por oleada +7 % vida, +6 % daño, +2 % velocidad (tope ×1,3) y más campeones",
      "Locomoción procedural de enemigos (f2-7): SRCrowd ampliado a 6 marchas procedurales GPU (0 CPU extra) + engine/procedural-locomotion.js (SRLoco: 2-bone IK + Foot Locking + muelles lean/bank/bob/hit-react + brazos reactivos en cercanos)",
      "Jefe nuevo Ōmukade 大百足 (f2-3): engine/worm-boss.js (SRWorm: 18 segmentos Verlet + colisión SRPhysics + 36 patas IK en onda + InstancedMesh Sumi-e + avisos 危 + postura BPO y ejecución 忍殺 que corta segmentos de la cola; sale en oleada 15 y en Dojo)",
      "Apertura dopaminérgica de cofres 箱: anticipación squash-and-stretch + crescendo pentatónico Yo + redoble taiko + micro-silencio antes del estallido, haz de luz + fuente física de monedas koban y tinta en canvas, ruleta con desaceleración exponencial y clic por cada premio, sello hanko + puntos de nivel animados, toque para saltar y botón 金箱 Probar cofre en Dojo"
    ],
    notBuiltYet: [
      "Ajustar los costes del árbol v2 tras la prueba en Android; sumidero para recursos sobrantes; el ranking no distingue las salidas en oleada alta",
      "Prueba en el Android de Daniel de todo lo anterior",
      "f1-3 HUD táctil y f1-6 game feel por niveles completo",
      "Hoja de equilibrio sin actualizar (cargas del dash, KG.late, cofres y postura)",
      "Los cofres que hay en el suelo al guardar vuelven a aparecer en otro sitio al continuar (se guarda la cola RUN.kg.chQ, no la posición)"
    ],
    warnings: [
      "El Modo Historia está DESCARTADO (Daniel, 8 dic 2026). No volver a crearlo; sus piezas se reciclan en la Arena.",
      "Menos botones: no añadir botones nuevos al HUD táctil sin hablarlo con Daniel.",
      "engine/story-core.js sigue en el repo (sin cargar en index.html) solo como librería de postura/ejecución reutilizable.",
      "Solo subir a `dev` (`git push origin dev`); NUNCA hacer push a `main` sin permiso explícito de Daniel."
    ]
  },

  pillars: [
    {
      kanji: "斬",
      title: "Hack-and-slash con peso",
      desc: "Combos, cargados y especiales que se sienten; cada golpe se lee y se nota en el mando táctil."
    },
    {
      kanji: "群",
      title: "Hordas y supervivencia",
      desc: "Oleadas crecientes, yokai, onis y jefes: aguantar, moverse y limpiar la pantalla."
    },
    {
      kanji: "鍛",
      title: "Progresión que engancha",
      desc: "Bendiciones Kago, forja, armas desbloqueables, estilos Ryū, árbol del rōnin y prestigio."
    },
    {
      kanji: "墨",
      title: "Tinta clara en 2 pulgares",
      desc: "Sumi-e blanco, negro y rojo; visual antes que texto; pocos botones y 60 fps en Android."
    }
  ],

  notNow: [
    "Modo Historia / brawler estilo Sekiro (descartado el 8 dic 2026).",
    "Botones nuevos en el HUD táctil (guardia, fijar objetivo…): se busca menos botones, no más.",
    "Publicar en tienda (Play Store) hasta cerrar combate, contenido y rendimiento.",
    "Migrar a Godot u otro motor.",
    "Asedio con amigos reales por red (sigue con bots) hasta que el rendimiento móvil esté resuelto."
  ],

  phases: [
    {
      id: "f0-giro",
      code: "F0",
      title: "Giro a survivor hack-and-slash",
      subtitle: "Retirar el Modo Historia, primer cambio de combate y roadmap nuevo.",
      status: "done",
      gate: "Daniel decide la dirección (8 dic 2026): survivor hack-and-slash.",
      metrics: [
        "Modo Historia fuera de index.html sin romper Arena, dojo, asedio ni mapas",
        "npm test y test:e2e en verde"
      ],
      tasks: [
        { id: "f0g-1", title: "Quitar el Modo Historia de index.html y el clip de guardia del editor", tag: "Limpieza", status: "done", owner: "Claude Code", notes: "STORY, Callejón (mapa 2), botones 守/◎ y teclas L/F fuera. engine/story-core.js queda en el repo para reciclar postura/ejecución." },
        { id: "f0g-2", title: "Dash con 2 cargas tras el especial (mismo botón)", tag: "Combate", status: "done", owner: "Claude Code", notes: "DASHC (2 cargas, 1,25 s), 3 puntos sobre LANZAR, sacudida si no quedan." },
        { id: "f0g-3", title: "Roadmap, GDD y handoff orientados a survivor", tag: "Docs", status: "done", owner: "Claude Code", notes: "Pilares 斬 群 鍛 墨." }
      ]
    },
    {
      id: "f1-combate",
      code: "F1",
      title: "Combate más claro",
      subtitle: "Que cada acción se entienda sin leer: dash con cargas, esquiva perfecta, avisos y golpes que se notan.",
      status: "in_progress",
      gate: "Daniel juega varias partidas en Android y dice que el combate se entiende y se siente mejor que en la v1.7.",
      metrics: [
        "Nadie pregunta «¿por qué no puedo hacer dash?»: las cargas se ven de un vistazo",
        "Los ataques fuertes de onis y jefes se leen antes de recibirlos",
        "Ningún botón táctil nuevo"
      ],
      tasks: [
        { id: "f1-1", title: "Dash con cargas visible y ajustado en Android", tag: "Combate", status: "in_progress", owner: "Claude Code + Daniel", notes: "Hecho en dev. Falta la prueba de Daniel: tiempo de recarga, número de cargas y posición de los puntos." },
        { id: "f1-2", title: "Pulir la esquiva perfecta 避", tag: "Combate", status: "in_progress", owner: "Claude Code", notes: "Hecho: devuelve una carga y destello. Pendiente según la prueba: ventana (KG.pdWin 0,35 s), recarga (1,5 s) y señal más clara de que llega un golpe." },
        { id: "f1-3", title: "Revisar el HUD táctil: menos botones y más claros", tag: "Móvil", status: "pending", owner: "Por asignar", notes: "Estudiar gancho contextual, cambio de arma y tamaño/posición de botones." },
        { id: "f1-4", title: "Avisos 危 en ataques fuertes de onis y jefes", tag: "Combate", status: "done", owner: "Claude Code", notes: "PERIL: 危 encima y zona roja que se llena (círculo, cono, línea) en onis aka/ki/midori, Ō-oni y Karura. Commit 241be52." },
        { id: "f1-5", title: "Postura y ejecución 忍殺 en jefes", tag: "Combate", status: "done", owner: "Claude Code", notes: "BPO en index.html (sin story-core): golpes, espalda y esquiva perfecta llenan la postura; rota, 3,2 s aturdido y 忍殺 quita 18 %. Onis normales aún no. Commit 617d47d." },
        { id: "f1-6", title: "Game feel por niveles (golpe, esquiva perfecta, ejecución)", tag: "Game Feel", status: "in_progress", owner: "Claude Code", notes: "Reciclado de storyFeel: hit-stop, temblor, destello y bajada de sonido escalados, con los interruptores de Ajustes." },
        { id: "f1-7", title: "Validación en Android", tag: "Móvil", status: "pending", owner: "Daniel + Agente", notes: "Puerta Go/No-Go de la fase." }
      ]
    },
    {
      id: "f2-contenido",
      code: "F2",
      title: "Contenido y progresión",
      subtitle: "Más razones para volver a jugar: mapas, jefes, armas y metas largas.",
      status: "pending",
      gate: "Daniel quiere seguir jugando después de superar la oleada 20.",
      metrics: [
        "Un mapa y un jefe nuevos jugables",
        "Cada arma revisada con su estilo y su especial pulidos"
      ],
      tasks: [
        { id: "f2-1", title: "Revisión arma por arma (tras la kusarigama)", tag: "Armas", status: "pending", owner: "Por asignar", notes: "Animaciones editables en el editor, especial y estilo Ryū de cada una." },
        { id: "f2-2", title: "Tercer mapa (Blender/MAPJ)", tag: "Mapas", status: "pending", owner: "Por asignar", notes: "Con el addon de Blender; ampliar MAPJ más allá del bosque." },
        { id: "f2-3", title: "Jefe nuevo: Ōmukade 大百足 (ciempiés/gusano procedural)", tag: "Enemigos", status: "done", owner: "Antigravity (Gemini)", notes: "Implementado en engine/worm-boss.js (SRWorm) e integrado en index.html (oleada 15 + botón en Dojo). 18 segmentos Verlet con límite angular, colisión SRPhysics, 36 patas IK en onda, renderizado InstancedMesh sumi-e, avisos 危 (embestida lineal y látigo circular), postura BPO y ejecución 忍殺 con corte de cola. Verificado con Vitest + Playwright + captura visual." },
        { id: "f2-4", title: "Metas largas: árbol del rōnin, prestigio y desafíos", tag: "Progresión", status: "in_progress", owner: "Claude Code", notes: "Árbol v2 (8 dic 2026): 7 ramas, 60 nodos, 5 recursos, 58 logros, bestiario, salidas y retos 難. Diseño en 02-DOCS/wiki/ftd/arbol-ronin-v2.md. Faltan objetivos semanales y ajustar costes." },
        { id: "f2-5", title: "Cofres 箱 con objetos pasivos 道具 y transformaciones", tag: "Progresión", status: "done", owner: "Claude Code", notes: "Petición de Daniel (estilo Vampire Survivors). CH, DOGU, DGREC. Commit 3451ed9. Falta ajustar con su prueba." },
        { id: "f2-6", title: "Más dificultad desde la oleada 10", tag: "Equilibrio", status: "done", owner: "Claude Code", notes: "Daniel: «muy raro morirse» desde la 10. KG.late/lateK. Commit 8c17c29. Ajustar tras su prueba." },
        { id: "f2-7", title: "Locomoción procedural de enemigos (Foot-IK + SRCrowd)", tag: "Animación", status: "done", owner: "Antigravity (Gemini)", notes: "Implementado en src/engine/gpu-crowd.js (6 marchas procedurales GPU, ~135 KB VRAM, 0 CPU extra) y engine/procedural-locomotion.js (SRLoco: IK analítico 2 huesos + Foot Locking sin patinaje + muelles lean/bank/bob/hit-react + brazos reactivos). 41/41 tests Vitest y verificado en Chrome Playwright." },
        { id: "f2-8", title: "Mesa AR 卓 para Meta Quest 3 (passthrough)", tag: "Plataforma", status: "in_progress", owner: "Claude Code", notes: "engine/xr-table.js (SRXR) + bloque XR de index.html: immersive-ar, hit-test y ancla, tablero escalado y recortado sobre la mesa, mandos del Quest como mando virtual, adelante = donde miras, HUD en la mesa. 11 dic: menú 3D estilo tinta (láser + gatillo/pellizco, toque con dedo o mando, stick un hueco), sin agarre lateral, popping arreglado (cámara unión de los ojos). Vitest 118/118 + Playwright con IWER. Falta probarlo en las gafas (fps en la oleada 10). Detalle en 02-DOCS/wiki/ftd/mesa-ar-quest.md." }
      ]
    },
    {
      id: "f3-rendimiento",
      code: "F3",
      title: "Rendimiento móvil",
      subtitle: "60 fps estables en Android con hordas grandes.",
      status: "pending",
      gate: "45–60 fps en el Android de Daniel en la oleada 15 del bosque.",
      metrics: [
        "≥45 fps en Android gama media con ~90 enemigos",
        "Sin tirones al morir muchos enemigos a la vez"
      ],
      tasks: [
        { id: "f3-1", title: "Medir en Android real (oleadas 6, 15 y bosque)", tag: "Rendimiento", status: "pending", owner: "Daniel + Agente", notes: "Base para decidir qué optimizar." },
        { id: "f3-2", title: "Simplificar enemigos lejanos y limitar visibles", tag: "Rendimiento", status: "pending", owner: "Por asignar", notes: "GPU crowd (SRCrowd), LOD y tope de dibujados." },
        { id: "f3-3", title: "Gore y partículas según presupuesto", tag: "Rendimiento", status: "pending", owner: "Por asignar", notes: "Ajustar SRGore y goreLite con datos de Android." },
        { id: "f3-4", title: "Valorar dividir index.html en módulos", tag: "Código", status: "pending", owner: "Por asignar", notes: "Solo si ayuda a cargar más rápido en móvil." }
      ]
    },
    {
      id: "c2-segunda-campana",
      code: "C2",
      title: "2.ª Campaña por venir",
      subtitle: "Continuación post-v1.8: rebalanceo empírico, evolución visual del rōnin/armas, 3 nuevos biomas con reglas vivas, Contratos de Calamidad y sumidero post-árbol.",
      status: "pending",
      gate: "Auditoría multi-agente de 5h sobre dev completada + Daniel valida la hoja de ruta de contenido, progresión y mejoras visuales.",
      metrics: [
        "0 bugs críticos de progresión/jefes (Ōmukade equiparado al 100 % con Ō-oni/Karura, bloqueo de reentrada en kgPickOni y anti-atasco de fin de oleada)",
        "Brecha de oro/min entre armas iniciales reducida de 15× a <2× sin perder identidad; desbloqueo de armas sin bloqueo por azar puro del suelo",
        "Progresión visual legible sin texto: armas, estelas Sumi-e y silueta del rōnin mutan con rareza, afilado, Henge y despertar 真打 Shin'uchi",
        "3 nuevos biomas de oleadas con mecánicas espaciales + Contratos de Calamidad 災 (1-10) + Altar Kintsugi para excedentes del Árbol v2 (0 botones táctiles nuevos)"
      ],
      tasks: [
        { id: "c2-1", title: "Parche de integridad post-v1.8 (Ōmukade, kgPickOni, Bosque B-14 y anti-atascos)", tag: "Bugs / Core", status: "done", owner: "Claude Code", notes: "Corregir B-01..B-20 verificados en dev: Ōmukade (+20 魂, desbloqueo Ryū, logro komu 印, Matajefes, armadura/fases e inmunidad a ejecuciones «jefes no»), bloqueo done='1' en kgPickOni (evita salto de oleadas), spawnYokai en suelo en Bosque (arregla 50 % softlock de Onis a 16-20 m en cerezos), mapPull en updateZombies (evita auto-salto de valla 1,1 m), tope de spawns secundarios con waveQueue=0, caída de enemigos en tejados, #fjPick cerrado en openForge y veneno no letal con contrajuego por dash." },
        { id: "c2-2", title: "Rebalanceo de armas, estilos Ryū, Forja, Cofres y desbloqueo híbrido WPU", tag: "Equilibrio", status: "done", owner: "Claude Code", notes: "Rescatar Nitō (0.75→0.92) y Tekkō (1.0→1.12), suavizar SHOTSLOW de Tanegashima (0.35→0.52), acotar Ofuda (×7.5→×3.2), arreglar 5 estilos Ryū regresivos (Fūma, Kusari-kama, Oni-no-te, Abe, Niten), Pity Kintsugi en Piedra de los dioses (evita 44,9 % degradación de Letal), acero sin penalización por oleada, curva híbrida CH.need + tope de 2 Henge activos (evita clones 5/5 en Ol. 14), bajar hyotan (0.3→0.18) y peso ×3 + compra de planos en WPU (baja P99 de 6,11 h a 1,68 h)." },
        { id: "c2-3", title: "Reforma de Bendiciones Kago, Santuarios Hokora, Dados y Fusiones", tag: "Progresión", status: "done", owner: "Claude Code", notes: "Siempre 2 santuarios en suelo accesible; pulsar 🎲 Dados rota también el Kami oferente; habilitar a Inari desde oleada 1; dar utilidad anti-jefe a Fūjin (+65 % daño a inmunes al empuje), Benzaiten (Discordia: +20 % postura) y Raijin (rebote 1v1); equilibrar curación de fusiones chibana/ketsugetsu/kekkyo." },
        { id: "c2-4", title: "Evolución visual Sumi-e de armas, estelas, Henge y tarjetas de mejora", tag: "Visual / UX", status: "done", owner: "Claude Code", notes: "Uniforms uRarity/uAfi en estela trMat (trazo kasure + chispas kintsugi + halo Divino/humo Terrorífico), vetas doradas en mallas WT, adornos 3D ligeros en kgDrawPlayer por cada Henge (cuernos Oni, alas Tengu, colas Zorro, orbes Dragón, sombra Ninja) y chips visuales en cartas #kgo («−1 golpe por zombi» y ruta a Fusión)." },
        { id: "c2-5", title: "Despertar de Armas (真打 Shin'uchi — evoluciones supremas intra-partida)", tag: "Contenido", status: "done", owner: "Claude Code", notes: "12 evoluciones aspiracionales en oleadas 12-16 al combinar Arma Legendaria + 2 Martillos Tsuchi / Estilo Ryū, mutando nombre, aspecto y golpe final del combo sin añadir botones." },
        { id: "c2-6", title: "Micro-objetivos vivos dentro de la oleada (Campanas, Sellos y Mensajeros)", tag: "Gameplay", status: "done", owner: "Claude Code", notes: "Romper el kiting pasivo sin botones nuevos: Campanas Malditas 鐘 (escolta de campeones → cofre carmesí), Círculos de Purificación 祓 (mantener zona 12 s → Omiki en vivo) y Kitsune/Tanuki de tejados (premia gancho y parkour)." },
        { id: "c2-7", title: "Bioma 3: Puerto Fantasma de Dan-no-ura + Jefe Umibōzu", tag: "Mapas / Jefes", status: "done", owner: "Claude Code", notes: "Muelles, barcos encallados y mástiles con gancho; Marea Carmesí cada 5 oleadas que electrifica/ralentiza cota 0; cangrejos Heikegani y coloso marino con postura en tentáculos/manos." },
        { id: "c2-8", title: "Bioma 4: Fragua Volcánica del Monte Hiei + Jefe Shuten-dōji", tag: "Mapas / Jefes", status: "done", owner: "Claude Code", notes: "Canales de escoria incandescente (empujar enemigos dentro los incinera), menas volcánicas explosivas de doble acero y rey Oni de 2 fases." },
        { id: "c2-9", title: "Bioma 5 Final: Eclipse del Santuario Roto + Hidra Yamata-no-Orochi", tag: "Endgame", status: "done", owner: "Claude Code", notes: "Clima cambiante cada 5 oleadas gobernado por un Kami corrupto y jefe final multicabeza en oleada 25 reutilizando y ampliando engine/worm-boss.js." },
        { id: "c2-10", title: "Contratos de Calamidad 災 (1-10), Altar Kintsugi post-Árbol y Ranking separado", tag: "Meta / Economía", status: "done", owner: "Claude Code", notes: "Sustituir inflación plana por contratos modulares con sellos por arma, abrir sumidero infinito para los +72 印 y excedentes de 🪙/角/霊/桜 (templado maestro, cosméticos de tinta y amuleto Omamori de Kami inicial) y separar en el ranking Camino Puro (Ol. 1) de Salidas 道." }
      ]
    }
  ],

  agentLog: [
    {
      date: "2026-12-15 20:10",
      agent: "Claude Code",
      phase: "C2 · 2.ª Campaña",
      done: "Dojo con todo lo de la Campaña 2: rareza, afilado y despertar del arma, y los tres objetivos (campana, círculo, zorro), además de mapas, marea, clima y monstruos que ya estaban. Prueba tests/e2e/verify-dojo-c2.mjs.",
      notDone: "Sin probar en Android ni Quest.",
      next: "Daniel prueba la Campaña 2 desde el dojo en el móvil.",
    },
    {
      date: "2026-12-15 19:45",
      agent: "Claude Code",
      phase: "C2 · 2.ª Campaña",
      done: "c2-9: Eclipse del santuario roto (mapa 4; se abre con la oleada 20 en Bosque, Puerto y Fragua), clima de dioses corruptos cada 5 oleadas (tormenta, ventisca, pétalos) y jefe final Yamata-no-Orochi (hidra de 8 cabezas cortables). Vitest 393/393 y pruebas del juego real en verde. Campaña 2 completa en dev.",
      notDone: "Sin probar en Android ni Quest. Orochi sin modelo GLB. Monjes herreros sin hacer. Hoja de equilibrio sin actualizar. verify-fragua intermitente (1 de 4).",
      next: "Daniel prueba en el móvil; luego v1.9 en main con su aprobación.",
    },
    {
      date: "2026-12-15 17:30",
      agent: "Claude Code",
      phase: "C2 · 2.ª Campaña",
      done: "c2-5 despertar de armas (12 evoluciones con golpe final propio) y c2-8 Fragua volcánica (mapa 3: escoria que mata, menas volcánicas) con el jefe Shuten-dōji de dos fases. Vitest 355/355 y pruebas del juego real (fragua, puerto, marinos, despertar, c2, contratos) en verde.",
      notDone: "Sin probar en Android ni Quest. fps de la Fragua sin medir. Monjes herreros sin hacer. Eclipse (c2-9) sin empezar.",
      next: "Eclipse del santuario roto (c2-9) con Yamata-no-Orochi.",
    },
    {
      date: "2026-12-15 08:00",
      agent: "Claude Code",
      phase: "C2 · 2.ª Campaña",
      done: "Cangrejo acorazado y jefe Umibōzu en el Puerto. Unidas en dev: c2-10 (calamidad, sello dorado, altar), c2-4 (poder visible), modelos de cangrejo, coloso y rey oni, y c2-7 (Puerto Fantasma con marea). Pruebas en verde.",
      notDone: "Sin probar en Android ni Quest. verify-contratos falla 1 de 4 veces. Rey oni sin meter en el juego; c2-5, c2-8 y c2-9 sin empezar.",
      next: "Despertar de armas (c2-5); rey oni y Fragua (c2-8).",
    },
    {
      date: "2026-12-14 20:50",
      agent: "Claude Code",
      phase: "C2 · 2.ª Campaña",
      done: "c2-1 (fallos críticos) y c2-6 (objetivos dentro de la oleada) en dev, con prueba en el juego real (tests/e2e/verify-c2.mjs).",
      notDone: "Sin probar en Android. c2-2, c2-3, c2-4, c2-7 y c2-10 están en ramas feat/c2-*, sin unir.",
      next: "Unir las ramas feat/c2-* en dev y seguir con el despertar de armas (c2-5).",
    },
    {
      date: "2026-12-14 19:05",
      agent: "Antigravity (Gemini)",
      phase: "C2 · 2.ª Campaña por venir (Auditoría 5h en dev)",
      done: "Completada auditoría autónoma multi-agente de 5 horas sobre dev (base v1.8 / 006c01c, sin tocar main ni index.html): creado bot Playwright tests/e2e/playtest-bot.mjs, >100 partidas reales + 20.000 simulaciones Monte-Carlo sobre las 12 armas, 8 dioses, 12 estilos Ryū Nv 5, 5 bandas del Árbol v2, 4 saltos 道, Bosque+Prestigio+難×3, Asedio, desbloqueo WPU, Guardar→page.reload()→Continuar, auditoría táctil 412×915 y FPS móvil CPU×4 (Ciudad 19,6 FPS vs Bosque 9,1 FPS). Catalogados 20 bugs/hallazgos (B-01..B-20) y redactado el Plan Maestro «2.ª Campaña por venir» (02-DOCS/wiki/planes/segunda-campana.md) e integrada la fase C2 (c2-1..c2-10) en roadmap-data.js, roadmap.md y handoff.md.",
      notDone: "No se tocó index.html ni main (esta fase era exclusivamente de auditoría, playtesting y planificación). Pendiente que Daniel apruebe el orden de ataque empezando por el parche c2-1.",
      next: "Daniel revisa 02-DOCS/wiki/planes/segunda-campana.md y roadmap.html (fase C2) y decide si aplicamos c2-1 (bugs críticos B-01..B-20) y c2-4 (mejoras visuales Sumi-e) en dev.",
      files: [
        "tests/e2e/playtest-bot.mjs",
        "02-DOCS/raw/worklog/2026-12-14-playtest-5h-campana2.md",
        "02-DOCS/wiki/planes/segunda-campana.md",
        "roadmap-data.js",
        "02-DOCS/wiki/gdd/roadmap.md",
        "02-DOCS/wiki/gdd/handoff.md"
      ]
    },
    {
      date: "2026-12-14 09:00",
      agent: "Claude Code",
      phase: "Publicación",
      done: "v1.8.1: el estilo tinta viene encendido por defecto en la web oficial, también para quien ya tenía ajustes guardados.",
      notDone: "El protagonista 3D y los números de daño siguen apagados por defecto en la web oficial (decisión de Daniel).",
      next: "Daniel prueba la Mesa AR en el Quest."
    },
    {
      date: "2026-12-13 23:59",
      agent: "Claude Code",
      phase: "Publicación",
      done: "v1.8 publicada en main con el visto bueno de Daniel: todo lo acumulado en dev desde la v1.7.",
      notDone: "Mesa AR sin probar en el Quest real. En la web oficial siguen apagados por defecto el estilo tinta, el protagonista 3D y los números de daño.",
      next: "Mirar Sentry y lo que cuente Daniel; corregir en dev y publicar 1.8.x si hace falta.",
    },
    {
      date: "2026-12-13 23:59",
      agent: "Claude Code",
      phase: "F2 · f2-8 Mesa AR 卓 (Meta Quest 3)",
      done: "Altura del mapa ajustable (al confirmar la zona y en la pausa, se recuerda), lo que queda entre las gafas y el rōnin se deshace como el borde del mapa, y giro continuo con el stick derecho sin mover la zona. Vitest 162/162, verify-xr y verify-all OK.",
      notDone: "Sin probar en el Quest real.",
      next: "Daniel prueba desde la silla: altura, velocidad de giro y tamaño del hueco.",
    },
    {
      date: "2026-12-13 23:55",
      agent: "Claude Code",
      phase: "F1 · Combate más claro",
      done: "Términos japoneses en español en todas las pantallas: estados, dúos, legendarias, martillos, estilos, emblemas, objetos, recursos, zombis y guía. Una prueba avisa si vuelve alguno. Vitest 157/157, verify-xr y verify-all OK.",
      notDone: "No cambian números ni claves guardadas. Armas, dioses y jefes conservan su nombre. La hoja de equilibrio sigue con los nombres antiguos.",
      next: "Daniel dice si algún nombre no le convence.",
    },
    {
      date: "2026-12-13 23:30",
      agent: "Claude Code",
      phase: "F2 · f2-8 Mesa AR 卓 (Meta Quest 3)",
      done: "Interfaz sin kanji: 155 dibujos propios en una fuente (tools/iconos) que sustituyen a cada símbolo en móvil, PC y AR. Árbol del rōnin como un árbol de verdad (tronco, ramas, flores en lo comprado); en la Mesa AR sale entero, con las 60 habilidades. Cartas con el dibujo grande. En AR: tienda y cofre con las manos, menús con dibujos, vida y gancho recolocados y límite del mapa limpio en la zona jugable. Un panel que se abre encima de la mano ya no se pulsa solo. Vitest 156/156, verify-xr OK dos veces seguidas y verify-all OK.",
      notDone: "Sin probar en el Quest real ni en el Android de Daniel. Quedan palabras japonesas en letras latinas (Shinpō, Kihon, Henge).",
      next: "Daniel mira el árbol en el Quest y en el móvil y dice qué dibujos no se entienden.",
    },
    {
      date: "2026-12-13 18:40",
      agent: "Claude Code",
      phase: "F2 · f2-8 Mesa AR 卓 (Meta Quest 3)",
      done: "Forja 鍛 en 3D: coges la piedra con el gatillo y la frotas contra la hoja, el acero es un martillo y el kanji cae como un sello; láser y stick siguen valiendo. El arma del suelo, que en AR no se podía coger, sale en una tarjeta a tu derecha sin parar la partida. Vitest 148/148, verify-xr y verify-all OK.",
      notDone: "Sin probar en el Quest real: altura del banco y cuánto hay que frotar. Los números de la forja no cambian.",
      next: "Daniel prueba la forja en el Quest y dice si el gesto es cómodo, y los fps en la ciudad y en el bosque.",
    },
    {
      date: "2026-12-13 17:30",
      agent: "Claude Code",
      phase: "F2 · f2-8 Mesa AR 卓 (Meta Quest 3)",
      done: "El enlace de githack no abre los días de fútbol (bloqueo de Cloudflare). `tools/servidor-quest.py` sirve el juego por HTTPS en la WiFi de casa. Probado en Chrome desde la IP local: carga sin errores.",
      notDone: "Sin probar desde el Quest. El juego no cambia.",
      next: "Daniel prueba la Mesa AR en el Quest y dice los fps en la ciudad y en el bosque.",
    },
    {
      date: "2026-12-13 16:30",
      agent: "Claude Code",
      phase: "F2 · f2-8 Mesa AR 卓 (Meta Quest 3)",
      done: "Escaneo de la habitación si el Quest no la tiene; la zona de juego se dibuja arrastrando sobre mesa, cama o suelo (más grande = más mapa); se juega desde cualquier lado; zoom con topes jugables; sin popping (lo que se dibuja depende de la mesa, no de la cabeza); borde que se rompe en piezas con humo de tinta y mapa que crece al empezar. Vitest 139/139, verify-xr y verify-all OK.",
      notDone: "Todo medido en el emulador: sin probar en el Quest el escaneo real, los fps ni el popping. El bosque es lo más pesado (655k triángulos).",
      next: "Daniel lo prueba en el Quest con el enlace de dev y ?ardebug=1, y dice los fps en la ciudad y en el bosque.",
    },
    {
      date: "2026-12-13 12:00",
      agent: "Claude Code",
      phase: "F2 · f2-8 Mesa AR 卓 (Meta Quest 3)",
      done: "Las cartas (bendiciones, martillos, pactos) aparecen en arco a tu alrededor y se eligen de un puñetazo, con mancha de tinta, sello y vibración; el láser sigue (elige al soltar el gatillo). Vitest y verify-xr OK.",
      notDone: "Sin probar en el Quest real: alcance y fuerza del golpe, manos sin mando. Pedido por Daniel y solo planificado: escaneo de la habitación, zona de juego, límite de zoom, popping y borde del mapa con efecto.",
      next: "Aprobar el plan 02-DOCS/wiki/sdd/plans/mesa-ar-inmersion.md y construirlo.",
    },
    {
      date: "2026-12-11 12:00",
      agent: "Claude Code",
      phase: "F2 · f2-8 Mesa AR 卓 (Meta Quest 3)",
      done: "Tras probarlo Daniel en el Quest: menú 3D de papel washi al alcance de la mano (cartas de kami, botones en tinta), láser con gatillo o pellizco, toque con la yema o la punta del mando, stick un hueco por toque según el panel (gridNav); sin agarre lateral (recolocar y seguir en la pausa); popping al girar la cabeza arreglado (T.preRender rehace la cámara unión) y sombreadores precompilados al colocar; la interfaz usa ShaderMaterial para no recortarse; en AR se ocultan Editor, Roadmap, XR y Mesa AR del menú. Vitest 118/118, verify-xr y verify-all OK.",
      notDone: "Sin probar en el Quest real: manos (hand-tracking), vibración, distancia cómoda del panel, fps en la oleada 10.",
      next: "Daniel lo prueba en el Quest con el enlace de dev: elegir bendiciones con láser y tocándolas, y si sigue el popping.",
    },
    {
      date: "2026-12-10 23:00",
      agent: "Claude Code",
      phase: "F2 · f2-8 Mesa AR 卓 (Meta Quest 3)",
      done: "Modo de realidad mixta: botón 🥽 (solo si el navegador puede immersive-ar, o ?ar=1), retícula con hit-test y gatillo para fijar el tablero con XRAnchor, mapa a 1/45 recortado sobre la mesa con peana, agarre para mover/girar/escalar, stick derecho gira y hace zoom, seguir al rōnin. Mandos del Quest → mando virtual (mismos botones; el Bluetooth no cambia); adelante relativo a la cabeza. HUD y menús (armería, cartas, forja…) copiados en paneles sobre la mesa. Sin SUMIE, Effekseer ni sombras en AR; calidad 0, foveación. Arreglos de paso: las cartas .kcard se pueden elegir con mando y la pantalla completa ya no gasta el gesto. Vitest 101/101, verify-xr (IWER) y verify-all OK.",
      notDone: "Sin probar en un Quest 3 real: fps en la oleada 10, comodidad del tamaño, depth-sensing (?ardepth=1). El PDF resultó ser el dossier de UNIVERSAE (Unity); comparado en el FTD.",
      next: "Daniel abre el enlace de dev en el Quest Browser, entra en 🥽 Mesa AR y cuenta qué tal se ve y se juega.",
    },
    {
      date: "2026-12-10 22:30",
      agent: "Claude Code",
      phase: "F2 · Contenido: el lobo 狼 como enemigo",
      done: "YK.okami en index.html: manada (2 desde la oleada 6, 3 desde la 10) que corre, rodea en círculo y ataca de uno en uno (se agazapa 0,55 s con 危 en línea, salta y muerde 7). Modelo ZMW (okami.glb) en zmodel.js; OKAMI.step con posturas crouch/leap/bite (IK largo fijo, polos, topes); muerte de lado con ceniza (okDie/OKD). Botón en el dojo, ayuda ℹ y STY_SM. Vitest 87/87 y Playwright en el dojo sin errores.",
      notDone: "LOD, galope, nodo del bestiario, lobos en el Asedio y hoja de equilibrio. Sin prueba en Android.",
      next: "Daniel lo prueba en dev y ajustamos velocidad, daño y frecuencia (OKM).",
      files: ["index.html", "models/zmodel.js", "models/okami-pose.js", "tests/unit/okami-pose.test.js", "editor.html", "shaders.html", "modelo.html", "02-DOCS/wiki/ftd/lobo-okami.md", "02-DOCS/wiki/gdd/handoff.md", "roadmap-data.js", "CLAUDE.md"]
    },
    {
      date: "2026-12-10 22:00",
      agent: "Claude Code",
      phase: "F1 · Kusarigama: cadena al más fuerte",
      done: "Especial CADENA: la hoz va sola al enemigo más fuerte a la vista (kusaPick: jefe > yokai > zombi, más vida), te arrastra y al llegar te lanza al aire con una onda de 3,2 m (kusaBurst). Sin nadie a la vista, como antes. Probado en el dojo con un oni.",
      notDone: "Sin probar en Android.",
      next: "Daniel lo prueba y ajustamos altura/daño de la onda.",
    },
    {
      date: "2026-12-10 21:00",
      agent: "Claude Code",
      phase: "F1 · Repaso de Hero VFX 墨",
      done: "Tras la prueba de Daniel: círculo henge tumbado en el suelo (VFX_ROT), sin generación infinita en el conversor, vida máxima por efecto (VFX_LIFE, stopRoot + corte, ≤1,9 s), escala fija para la muerte de jefe y escala limitada en la postura; fuera los remates 危, el slam y kusaThrow; el tajo cargado solo con carga completa. 9 efectos en 11 ganchos. Vitest 81/81 y Playwright sin efectos vivos a los 2,2 s.",
      notDone: "Sin repetir la prueba en Android.",
      next: "Daniel lo prueba en dev y dice si algún efecto sobra o se queda corto.",
    },
    {
      date: "2026-12-10 19:35",
      agent: "Antigravity (Gemini)",
      phase: "F1/F2 Game Feel (apertura dopaminérgica de cofres 箱)",
      done:
        "Reconstruida la apertura de cofres (chRender / KGH.chGo + CSS) con psicología de survivor: anticipación squash-and-stretch con vibración creciente, crescendo musical pentatónico japonés (Yo) + taiko vía Web Audio respetando Ajustes, micro-silencio de 75 ms antes de volar la tapa, haz de luz + flash (respeta Destellos y reduced-motion) + fuente física en canvas de monedas koban y chispas de tinta, ruleta con desaceleración exponencial por premio, acordes ascendentes (y gong en jackpot Henge), sello hanko en NUEVO/Nv, resalte de pareja Henge, salto rápido al tocar y botón 金箱 Probar cofre en el Dojo. También conectado Ōmukade para soltar cofre dorado al morir. Verificado con Vitest y capturas Playwright 412×915.",
      notDone:
        "Prueba de sensaciones en Android real de Daniel. Sin tocar mapas ni main.",
      files: ["index.html", "tests/e2e/verify-chest.mjs", "roadmap-data.js", "02-DOCS/wiki/gdd/handoff.md"]
    },
    {
      date: "2026-12-10 19:30",
      agent: "Claude Code",
      phase: "F1 · Hero VFX 墨 (Effekseer)",
      done: "SRVFX (engine/vfx-effekseer.js) con EffekseerForWebGL 1.80.8 en local: carga perezosa, 10 efectos .efkefc Sumi-e (assets/vfx/efk, ejemplos CC0 pasados por tools/vfx/efk_sumie.py), dibujo dentro del WebGLRenderTarget de SUMIE con profundidad, tope 4/8 unidades, sin dibujar en calidad 0, Destellos apagado, movimiento reducido, móvil saturado o fallo de carga. 14 ganchos (bpoExec, bpoBreak, kgPerfect, Raijin, launchSlash, teleportToSword, slam, kusaThrow, backcut, kgSynFX/Henge, chestOpen, remates 危 de jefe y muerte de jefe). Vitest 13/13 y Playwright 412×915 sin errores.",
      notDone: "Sin prueba en Android. La escena base no llega a 50 fps con CPU ×4 en este PC (no es por la capa: sin efectos cuesta 0,05 ms; peor caso ~5 ms).",
      next: "Daniel prueba en dev y dice qué efectos agrandar, achicar o quitar (VFX_SCALE/VFX_COST).",
    },
    {
      date: "2026-12-10 18:30",
      agent: "Claude Code",
      phase: "F1 · Ventana 窓 animada",
      done: "La ventana se abre con muelle y rebote ardiendo como papel (brasas y chispas que se apagan en ~1 s), su borde fluye como tinta húmeda y un ensō rojo de pincel seco gira alrededor (CUT_GL, cutStep).",
      notDone: "Sin prueba en Android ni medida de fps.",
      next: "Que Daniel lo pruebe en dev y diga si quiere más o menos fuego, rebote o ensō.",
    },
    {
      date: "2026-12-10 18:05",
      agent: "Claude Code",
      phase: "F1 · Ajustes de la ventana 窓 y la silueta",
      done: "Ajustes → Gráficos → «Ver al rōnin cuando algo lo tapa»: ventana y silueta con interruptor propio (KGFX.win, KGFX.sil), tamaño de la ventana (KGFX.winR, 1-3 m) e intensidad de la silueta (KGFX.silA, 20-160 %), guardados en stickronin_fx.",
      notDone: "Sin prueba en Android.",
      next: "Que Daniel ajuste tamaño e intensidad a su gusto; si quiere, esos valores pasan a ser los de serie.",
    },
    {
      date: "2026-12-10 17:40",
      agent: "Claude Code",
      phase: "F1 · Cámara: ventana 窓 y silueta cuando algo tapa al rōnin",
      done:
        "Pedido de Daniel («como en Baldur's Gate»). Si una caja corta la línea cámara→rōnin (losClear a pies, pecho y cabeza), se abre con muelle un hueco redondo de borde de pincel (ondulado + punteado + aro de tinta) en lo que está DELANTE del rōnin y por encima de sus pies: terrazas y suelo de la ciudad, casas y piezas (townMat) y piezas del bosque. Va en el shader de sumi() con {cut:1} y los uniformes CUT_U que rellena cutStep. Además el protagonista 3D (ZMP, zmodel.js cfg.xray) dibuja su silueta en rojo tinta con borde brillante donde algo lo sigue tapando (depthFunc Greater, profundidad adelantada 0,5 m para no verse a través de sí mismo). Se quitó el punteado al 25 % de casas enteras (townFade) y el del bosque, salvo con la cámara metida en una pieza.",
      notDone:
        "Sin prueba de rendimiento en Android (el coste es un puñado de operaciones por píxel solo en los materiales que tapan). Con el protagonista en palos (modelo 3D apagado) no hay silueta. Los zombis no tienen silueta.",
      next: "Que Daniel lo pruebe en dev detrás de casas, terrazas y el ishigaki; ajustar radio (CUT.R 1,75 m) o intensidad de la silueta si hace falta.",
    },
    {
      date: "2026-12-10 16:50",
      agent: "Claude Code",
      phase: "F1 · Arreglo: rōnin hundido en los muros de la ciudad",
      done:
        "Daniel vio en Android que al colgarse o trepar por los muros de la Ciudad de la montaña el rōnin quedaba dentro de la piedra y no se veía. Causa: las terrazas se dibujan con bultos, ceja y talud que salen hasta ~1 m de la caja de colisión (rockFace/stoneFace), y el rōnin se pega a la caja. Ahora townVisual guarda cuánto sale la piedra en cada punto (TOWN.skin) y townSkin aparta el dibujo del rōnin (y el ancla de la bufanda) esa distancia, con suavizado (P.skx/P.skz). La física, la trepa, el vault y el gancho no cambian.",
      notDone:
        "Solo se mueve el dibujo: al pie del ishigaki el rōnin se ve hasta ~0,9 m por fuera de su posición física. Zombis trepadores siguen pudiendo meterse en la piedra. Falta prueba de Daniel en Android.",
      next: "Que Daniel cuelgue y trepe por el ishigaki del castillo y por las terrazas de roca en dev.",
    },
    {
      date: "2026-12-10 10:30",
      agent: "Claude Code",
      phase: "F1 · Game feel: Foot IK del protagonista",
      done:
        "SRPIK (src/engine/player-ik.js → engine/player-ik.js): pies sobre el escalón real (groundAt), pelvis que baja con muelle hacia el pie más bajo, rodillas hacia delante con solveTwoBoneIK, pies clavados sin patinar respetando el peso de piernas de los ataques, tronco sin saltos al subir escalones, manos clavadas al borde en vault/over/climb con el tronco doblado desde la pelvis, y aterrizaje con muelle proporcional a la caída (también picado, golpe al suelo y teletransporte de ofuda). 66/66 tests, Playwright en la escalinata: pies a ≤2,4 cm del suelo, 0 rodillas y codos al revés, ~9 µs por frame con CPU ×4.",
      notDone:
        "La curva de altura del vault no se tocó: la mano solo apoya al despegar (1-2 frames) y en climb ~9 frames. Falta prueba de Daniel en Android.",
      files: ["src/engine/player-ik.js", "engine/player-ik.js", "scripts/build-engine.mjs", "index.html", "tests/unit/player-ik.test.js", "CLAUDE.md", "roadmap-data.js", "02-DOCS/wiki/gdd/handoff.md", "02-DOCS/wiki/sdd/specs/ronin-foot-ik.md", "02-DOCS/wiki/sdd/plans/ronin-foot-ik.md"]
    },
    {
      date: "2026-12-10 07:30",
      agent: "Claude Code",
      phase: "F2 · Asedio = progresión normal; ciudad en asedio y Cacería",
      done:
        "kgReal() (normal o asedio) en la progresión: armería al empezar el asedio, forja con piedras, armas de la forja normal, menas, cofres, orbe, martillos, trato del oni, tienda, oro y recursos para el árbol (se abre al acabar), bonos del árbol, desbloqueo de armas y logros. Jefes del asedio: Karura, Ō-oni y Ōmukade. Apariciones comprobadas en la ciudad; spawnYokai con mapPull; armas de Cacería dentro del borde y fuera de cajas. Textos del ℹ y CLAUDE.md al día.",
      notDone:
        "Cacería sin Kago (Daniel eligió solo el mapa ahí). Sin cambios de números; hoja de equilibrio sin tocar. Falta prueba de Daniel en Android.",
      files: ["index.html", "CLAUDE.md", "roadmap-data.js", "02-DOCS/wiki/gdd/handoff.md"]
    },
    {
      date: "2026-12-09 21:30",
      agent: "Claude Code",
      phase: "F2 · f2-3 Ōmukade 大百足 v2 (aspecto y terreno)",
      done:
        "worm-boss.js reescrito: cadena Verlet 3D que sigue el rastro de la cabeza y se agarra a las paredes, colisión 3D sin inercia, crawlHead (trepa terrazas si el jugador está más alto o si está atascada, rodea paredes, nunca las vallas del borde) y renderizador nuevo (placas acorazadas con quilla roja y pinchos, cabeza roja con ocelos, antenas, forcípulas, patas de 3 piezas y patas de la cola; 8 llamadas de dibujo). Se estrella contra la pared al embestir. 8 pruebas nuevas (trepar, no atravesar, rodillas hacia su polo, huesos de largo fijo, pies sin patinar); npm test 54/54; 53,8 fps en móvil simulado con 47 zombis.",
      notDone:
        "Sin cambios de daño ni vida; hoja de equilibrio sin tocar. Falta prueba de Daniel en Android.",
      files: ["src/engine/worm-boss.js", "engine/worm-boss.js", "index.html", "tests/unit/worm-boss.test.js", "CLAUDE.md", "roadmap-data.js", "02-DOCS/wiki/gdd/handoff.md"]
    },
    {
      date: "2026-12-09 17:05",
      agent: "Antigravity (Gemini)",
      phase: "F2 implementación (f2-7 locomoción procedural + f2-3 jefe Ōmukade 大百足)",
      done:
        "Construidos y compilados engine/gpu-crowd.js (ampliado a 6 marchas procedurales GPU), engine/procedural-locomotion.js (SRLoco: IK analítico 2 huesos, Foot Locking sin patinaje, muelles de torso lean/bank/bob/hit-react y brazos reactivos) y engine/worm-boss.js (SRWorm: jefe Ōmukade 大百足 de 18 segmentos Verlet + colisión SRPhysics + 36 patas IK + InstancedMesh Sumi-e + avisos 危 + postura BPO + ejecución 忍殺 con corte de cola). Integrado en index.html (oleada 15 + botón en Dojo) sobre la Ciudad de la montaña de Claude Code y subido a dev.",
      notDone:
        "No se tocaron mapas ni modelos Blender. Pendiente prueba de Daniel en Android.",
      files: [
        "src/engine/gpu-crowd.js",
        "src/engine/procedural-locomotion.js",
        "src/engine/worm-boss.js",
        "engine/gpu-crowd.js",
        "engine/procedural-locomotion.js",
        "engine/worm-boss.js",
        "scripts/build-engine.mjs",
        "index.html",
        "tests/unit/procedural-locomotion.test.js",
        "tests/unit/worm-boss.test.js",
        "tests/e2e/verify-procedural.mjs",
        "roadmap-data.js",
        "02-DOCS/wiki/gdd/roadmap.md",
        "02-DOCS/wiki/gdd/handoff.md"
      ]
    },
    {
      date: "2026-12-09 09:30",
      agent: "Claude Code",
      phase: "F2 contenido",
      done: "Ciudad: guirnaldas solo entre casas reales; borde natural (superelipse con entrantes) con valla japonesa de tablas y bambú, sin casas en la periferia, bosque y suelo oscuro fuera; cajas y carros abandonados; árboles hechos en Blender con geometry nodes (matsu y sugi). Zombis y menas nunca fuera de la valla. 58,5 fps en móvil simulado.",
      notDone: "Prueba en Android; terrazas de fuera de la valla siguen cuadradas.",
      files: ["index.html", "models/src/ciudad/blender_kit.py", "models/ciudad/*.glb", "models/src/ciudad/kit_gen.py", "02-DOCS/wiki/ftd/mapa-ciudad-montana.md", "02-DOCS/wiki/gdd/handoff.md", "roadmap-data.js", "CLAUDE.md"]
    },
    {
      date: "2026-12-09 07:20",
      agent: "Claude Code",
      phase: "F2 contenido",
      done: "Guirnaldas de farolillos de la ciudad rehechas en Blender por código (cuerda trenzada en catenaria, chōchin, shide; 3 largos estirados de casa a casa). Arreglado el punto rojo del especial, que no se llenaba entre el 94 y el 100 % aunque ya se podía lanzar.",
      notDone: "Prueba en Android de Daniel.",
      files: ["index.html", "models/src/ciudad/guirnalda.py", "models/ciudad/guirnalda_*.glb", "02-DOCS/wiki/ftd/mapa-ciudad-montana.md", "02-DOCS/wiki/gdd/handoff.md", "roadmap-data.js", "CLAUDE.md"]
    },
    {
      date: "2026-12-09 01:30",
      agent: "Claude Code",
      phase: "F2 contenido",
      done:
        "Mapa 0 rehecho como Ciudad de la montaña 山の町 (78×78 m, 4 veces el área): pueblo, terraza de la yagura (4 m), castillo sobre ishigaki (8 m), colina de la pagoda, barranco con puentes cubiertos, santuario de torii y 8 escalinatas. 20 piezas modeladas con sculta (models/src/ciudad/kit_gen.py) dibujadas con InstancedMesh, tinta y transparencia por puntos; colisiones por pieza (TOWN.KIT); zombis trepadores también en la ciudad (TOWN.cols); 4 secretos 秘 con cofre dorado, oro, 印 y logro nuevo. Probado con Playwright (escaleras, secretos, trepadores, cambio de mapa, consola limpia) y rendimiento igual al mapa viejo (58,5 frente a 58 fps con CPU ×4).",
      notDone: "Prueba en Android; trocear instancias por zonas si hace falta; más detalle (interiores, ropa tendida, carteles); el lobo como enemigo.",
      files: ["index.html", "models/src/ciudad/kit_gen.py", "models/src/ciudad/*.sculta", "models/ciudad/*.glb", "02-DOCS/wiki/ftd/mapa-ciudad-montana.md", "02-DOCS/wiki/gdd/handoff.md", "roadmap-data.js", "CLAUDE.md"]
    },
    {
      date: "2026-12-09 00:30",
      agent: "Claude Code",
      phase: "F2 contenido",
      done:
        "Prueba del primer animal: lobo 狼 (okami) modelado con sculta (modelador por código, GPL-3, sin cuenta ni IA; se revisó el paquete npm sculta-3d 0.4.6 antes de usarlo) a partir del dibujo de Daniel: facetado de papel, melena en puntas, cuerda shimenawa roja con shide y ojos rojos. Generador models/src/okami/okami_gen.py (crea okami.sculta y models/rigs/okami.json), esqueleto de cuadrúpedo de 24 puntos y 17 tramos con prep_rig.py → models/okami.glb (2200 triángulos, paleta por piezas) y okami_rig.json. Pose procedural models/okami-pose.js (OKAMI.state/step): trote en diagonal, IK de 2 huesos con polo (codo atrás, rodilla delante, corvejón atrás), largos fijos, topes 35-172°, pies clavados, paso limitado a 0,4 m y cuerpo agachado al correr, cabeza y cola con muelle. Prueba tests/unit/okami-pose.test.js (8 casos). Visto con zmodel (mkZM) en Chrome sin errores.",
      notDone: "No está en index.html: falta el enemigo (IA de persecución, ataque, mkZM en zmBoot, dojo, códice, textos) y el galope a más de ~4 m/s. Sin LOD. Prueba en Android pendiente.",
      files: ["models/src/okami/okami_gen.py", "models/src/okami/okami.sculta", "models/src/okami/okami_src.glb", "models/rigs/okami.json", "models/okami.glb", "models/okami_rig.json", "models/okami-pose.js", "tests/unit/okami-pose.test.js", "02-DOCS/wiki/gdd/handoff.md", "roadmap-data.js", "CLAUDE.md"]
    },
    {
      date: "2026-12-08 23:45",
      agent: "Claude Code",
      phase: "F2 progresión",
      done:
        "Repaso de UI móvil del árbol v2 con la skill Impeccable: detalle y botón siempre visibles (árbol desplazable), pestañas de 44 px, kanji en vez de emoji, selector de salida 1/5/10/15/20 y retos con nombre en la armería, botones 爆/狂 en el dojo, aviso ● en los botones Árbol y textos viejos corregidos. Comprobado en 360×640, 412×915, 640×360 y 915×412.",
      notDone: "Prueba en Android y ajuste de costes.",
      files: ["index.html", "02-DOCS/wiki/ftd/arbol-ronin-v2.md", "02-DOCS/wiki/gdd/handoff.md", "roadmap-data.js", "CLAUDE.md"]
    },
    {
      date: "2026-12-08 23:15",
      agent: "Claude Code",
      phase: "F2 progresión",
      done:
        "Árbol del rōnin v2 a petición de Daniel: 7 ramas (力 命 運 宝 鍛 鬼 道) y 60 nodos con costes en 5 recursos (oro, 角 tsuno de onis y jefes, 霊 rei de yokai, 桜 sakura del bosque o prestigio, 印 hanko de logros); 58 logros de 18 estadísticas; bestiario que desbloquea enemigos (se pueden apagar) con dos zombis nuevos (爆 estalla al morir, 狂 se enfurece); salida en las oleadas 5/10/15/20 con bendiciones extra; retos 難 (viento, hierro, sangre) que multiplican el botín. Revisado con la skill roguelike-game-designer (instalada).",
      notDone:
        "Prueba en Android, ajuste de costes, hoja de equilibrio, sumidero de recursos sobrantes.",
      files: ["index.html", ".claude/skills/roguelike-game-designer/", ".claude/skills-terceros.md", "02-DOCS/wiki/ftd/arbol-ronin-v2.md", "roadmap-data.js", "02-DOCS/wiki/gdd/handoff.md", "CLAUDE.md"]
    },
    {
      date: "2026-12-08 22:00",
      agent: "Claude Code",
      phase: "F1 combate + F2 progresión",
      done:
        "Avisos 危 (F1-4), postura 体幹 y ejecución 忍殺 en jefes (F1-5), cofres 箱 con objetos 道具 y transformaciones por parejas, rama 宝 Tesoro en el árbol y dificultad extra desde la oleada 10. Probado con Playwright; npm test y test:e2e en verde.",
      notDone:
        "Prueba en Android, hoja de equilibrio, HUD táctil (f1-3) y game feel por niveles completo (f1-6).",
      files: ["index.html", "roadmap-data.js", "02-DOCS/wiki/gdd/handoff.md", "02-DOCS/wiki/gdd/roadmap.md", "02-DOCS/wiki/gdd/stick-ronin-gdd.md", "CLAUDE.md"]
    },
    {
      date: "2026-12-08 21:00",
      agent: "Claude Code",
      phase: "F0 giro → F1",
      done:
        "Por decisión de Daniel: se retiró el Modo Historia de index.html (y su clip de guardia del editor), el dash pasa a tener 2 cargas tras el especial en el mismo botón con 3 puntos de estado, la esquiva perfecta devuelve una carga, y el roadmap se rehízo como survivor hack-and-slash (combate claro, contenido y progresión, rendimiento móvil). Probado con Playwright, npm test 33/33 y test:e2e.",
      notDone:
        "Prueba en Android del dash con cargas, hoja de equilibrio, avisos 危 y postura en jefes.",
      files: [
        "index.html",
        "editor.html",
        "roadmap-data.js",
        "02-DOCS/wiki/gdd/handoff.md",
        "02-DOCS/wiki/gdd/stick-ronin-gdd.md",
        "02-DOCS/wiki/gdd/roadmap.md",
        "CLAUDE.md"
      ]
    },
    {
      date: "2026-12-08 20:15",
      agent: "Claude Code",
      phase: "Hito A",
      done:
        "Dentro de index.html: postura enemiga y ejecución 忍殺, duelista con 危 estocada/barrido, lock-on ◎, Callejón de Duelo (mapa 2 en código), game feel por niveles con destello negativo, bajada de sonido y sello hanko, gancho ofensivo al enemigo fijado con patada 蹴, combo aéreo y pose de guardia con clip editable katana:guard en editor.html. Probado con Playwright; npm test 33/33 y test:e2e OK. Arena, dojo, azoteas y bosque intactos.",
      notDone:
        "Prueba en Android (ha-6), Callejón en Blender/MAPJ, modelos propios de duelista. Hito B sin empezar.",
      files: [
        "index.html",
        "editor.html",
        "roadmap-data.js",
        "02-DOCS/wiki/gdd/handoff.md",
        "CLAUDE.md"
      ]
    },
    {
      date: "2026-12-08 18:30",
      agent: "Claude Code",
      phase: "F0 → Hito A",
      done:
        "Creó el modo STORY DENTRO de index.html (bloque «MODO HISTORIA»: startStory, storyStep, storyHurt, storyDie), cargó engine/story-core.js y conectó SRStory: guardia 守 (botón táctil, tecla L, LB del mando), parry 240 ms, bloqueo con postura, guardia rota y Mikiri. Kago apagado con TRAIN.story. Probado con Playwright en 915×412 (parry, bloqueo, rotura, golpe, muerte, rondas, salida al menú, Arena y dojo), npm test 33/33 y test:e2e verde.",
      notDone:
        "Postura/ejecución de enemigos, ataques 危, duelista, lock-on, animación de guardia editable, Callejón en MAPJ y prueba en Android.",
      files: [
        "index.html",
        "roadmap-data.js",
        "02-DOCS/wiki/gdd/handoff.md",
        "CLAUDE.md"
      ]
    },
    {
      date: "2026-12-08 00:46",
      agent: "Antigravity (Gemini)",
      phase: "F0 (corrección)",
      done:
        "Eliminó el prototipo aparte historia.html/story-alley.js (rechazado por Daniel por no reutilizar el motor real de index.html), devolvió Hito A a pending y f0-2 a pending, y fijó la regla inquebrantable de construir el Modo Historia DENTRO de index.html reutilizando parkour, gancho, animaciones BUILTIN de katana, ZMP/ZM y SUMIE reales.",
      notDone:
        "Aún no existe el modo STORY conectado dentro de index.html ni ningún elemento del Hito A sobre el motor real.",
      files: [
        "index.html",
        "scripts/build-engine.mjs",
        "roadmap-data.js",
        "02-DOCS/wiki/gdd/handoff.md",
        "AGENTS.md",
        "GEMINI.md",
        "CLAUDE.md"
      ]
    },
    {
      date: "2026-12-08 00:24",
      agent: "Antigravity (Gemini)",
      phase: "F0 (parcial)",
      done:
        "Sincronizó copia local con origin/dev (v1.7), bloqueó métricas físicas en src/story/metrics.js + level-design.md + stickronin_mapas.py y creó la librería pura engine/story-core.js con 8 tests Vitest (33/33 verdes). (El prototipo aparte historia.html creado en ese commit fue descartado y borrado en 00:46.)",
      notDone:
        "Conectar modo STORY dentro de index.html.",
      files: [
        "src/story/*",
        "engine/story-core.js",
        "02-DOCS/wiki/stack/level-design.md",
        "tools/blender/stickronin_mapas.py",
        "tests/unit/story-core.test.js"
      ]
    },
    {
      date: "2026-12-07 23:55",
      agent: "Antigravity (Gemini)",
      phase: "PRE",
      done:
        "Cerró el Grill-Me v2.0 con Daniel; redactó GDD y Roadmap; creó la web interactiva Sumi-e del roadmap (roadmap.html + roadmap-data.js) y el protocolo multi-agente.",
      notDone:
        "Sin cambios de código en el juego.",
      files: [
        "02-DOCS/wiki/gdd/stick-ronin-gdd.md",
        "02-DOCS/wiki/gdd/roadmap.md",
        "02-DOCS/wiki/gdd/handoff.md",
        "roadmap.html",
        "roadmap-data.js"
      ]
    }
  ]
};
