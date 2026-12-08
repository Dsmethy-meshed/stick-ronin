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
    baseline: "v1.7 publicada + dash con cargas en dev",
    engine: "Three.js 0.172.0 Web (index.html + Sumi-e + Blender + Editor)",
    updatedAt: "2026-12-08 21:00",
    updatedBy: "Claude Code (giro a survivor, dash con cargas, Historia retirada)",
    activePhaseId: "f1-combate",
    summary:
      "Daniel descartó el Modo Historia: el juego se centra en el survivor hack-and-slash de oleadas. Ya está en dev el primer cambio de combate: LANZAR hace el especial si está listo y, si no, gasta una de 2 cargas de dash que se recargan (3 puntos sobre el botón). La esquiva perfecta 避 devuelve una carga. El Modo Historia (guardia, lock-on, Callejón) se quitó de index.html. Siguen: más combate claro, contenido y progresión, y rendimiento móvil."
  },

  handoff: {
    whereWeLeftOff:
      "Commit 4245302 en dev: dash con 2 cargas (DASHC, dashRecharge, pipsHUD, #dpips) tras el especial en el mismo botón; la esquiva perfecta kgPerfect devuelve una carga y da un destello (negFlash, respeta Destellos). Se quitó el Modo Historia entero de index.html (STORY, Callejón/mapa 2, botones 守 y ◎, teclas L/F) y el clip de guardia del editor (GEN_V g14). engine/story-core.js y sus tests siguen en el repo, sin cargarse, para reciclar postura/ejecución.",
    nextExactStep:
      "1) Daniel prueba el dash con cargas en Android (https://raw.githack.com/Dsmethy-meshed/stick-ronin/dev/index.html): ¿1,25 s de recarga va bien? ¿se ven los 3 puntos sobre LANZAR? 2) Con su visto bueno, f1-4: avisos 危 legibles en los ataques fuertes de onis y jefes. 3) f1-5: postura y ejecución 忍殺 en jefes y onis grandes, reutilizando engine/story-core.js.",
    builtNow: [
      "Dash con 2 cargas tras el especial en el botón LANZAR (DASHC: 2 cargas, 1,25 s cada una, más rápido con recarga/bendición de dash)",
      "HUD: 3 puntos sobre LANZAR (rojo = especial, blancos = dash) y sacudida del botón si no quedan cargas",
      "Esquiva perfecta 避: devuelve una carga de dash y destello negativo breve (interruptor Destellos)",
      "Modo Historia retirado de index.html y su clip de guardia del editor",
      "Roadmap nuevo orientado a survivor hack-and-slash"
    ],
    notBuiltYet: [
      "Prueba del dash con cargas en el Android de Daniel",
      "Avisos 危, postura/ejecución en jefes y game feel por niveles (reciclados de Historia)",
      "Fases de contenido/progresión y de rendimiento móvil",
      "Actualizar la hoja de equilibrio con las cargas del dash"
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
        { id: "f1-4", title: "Avisos 危 en ataques fuertes de onis y jefes", tag: "Combate", status: "pending", owner: "Por asignar", notes: "Reciclado de Historia: aviso rojo de ~0,55 s antes del golpe; se esquiva con dash." },
        { id: "f1-5", title: "Postura y ejecución 忍殺 en jefes y onis grandes", tag: "Combate", status: "pending", owner: "Por asignar", notes: "Reciclado de Historia con engine/story-core.js: golpes y esquivas perfectas llenan su postura; rota, ejecución con sello hanko." },
        { id: "f1-6", title: "Game feel por niveles (golpe, esquiva perfecta, ejecución)", tag: "Game Feel", status: "pending", owner: "Por asignar", notes: "Reciclado de storyFeel: hit-stop, temblor, destello y bajada de sonido escalados, con los interruptores de Ajustes." },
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
        { id: "f2-3", title: "Jefe nuevo", tag: "Enemigos", status: "pending", owner: "Por asignar", notes: "Con avisos 危 y postura de la fase 1." },
        { id: "f2-4", title: "Metas largas: árbol del rōnin, prestigio y desafíos", tag: "Progresión", status: "pending", owner: "Por asignar", notes: "Ampliar MTREE/META con objetivos semanales o retos por arma." }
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
    }
  ],

  agentLog: [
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
