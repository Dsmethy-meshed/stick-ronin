/* ============================================================================
   Stick Rōnin 3D · Fuente de verdad del Roadmap y Estado Multi-Agente
   ----------------------------------------------------------------------------
   REGLA PARA TODOS LOS AGENTES:
   - Este archivo alimenta directamente `roadmap.html` (funciona en local file://,
     servidor local y GitHub Pages sin CORS).
   - REGLA INQUEBRANTABLE: El Modo Historia se construye SIEMPRE DENTRO del motor
     real de `index.html` reutilizando TODO lo existente (parkour, wallRun/stabWall,
     gancho real, animaciones de katana BUILTIN/editor, modelos 3D ZMP/ZM/ZMO,
     postprocesado SUMIE, gore SRGore, audio SRSFX y mapas MAPJ).
     PROHIBIDO crear juegos aparte o muñecos de cajas fuera del motor real.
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
    direction: "Dirección v2.0 · Brawler acrobático vertical estilo Sekiro",
    baseline: "v1.7 congelada como Modo Arena / Arcade",
    engine: "Three.js 0.172.0 Web (motor real de index.html + Sumi-e + Blender + Editor)",
    updatedAt: "2026-12-08 18:30",
    updatedBy: "Claude Code (modo STORY dentro de index.html)",
    activePhaseId: "hito-a",
    summary:
      "Fase 0 cerrada: el Modo Historia ya arranca DENTRO de index.html (botón 物 Historia en la portada, solo fuera de github.io) con el protagonista ZMP, la katana con las animaciones de Daniel, parkour, gancho, SUMIE y SRSFX reales, sin oleadas, Kago, guardado ni ranking. engine/story-core.js está conectado: guardia 守 con parry de 240 ms, bloqueo que llena la postura, guardia rota y Mikiri al esquivar. Siguiente: Hito A (Callejón de Duelo)."
  },

  handoff: {
    whereWeLeftOff:
      "Modo STORY operativo dentro de index.html (startStory, como el dojo/asedio, TRAIN.story). Reutiliza ZMP, katana BUILTIN, parkour, gancho, SUMIE y SRSFX reales. SRStory (engine/story-core.js) conectado en hurtPlayer/step: guardia 守 (botón táctil, tecla L, LB del mando), parry en los primeros 240 ms (弾, chispas blancas, aturde al atacante), bloqueo que llena la barra de postura, guardia rota (崩) y Mikiri al esquivar. Escenario provisional: azoteas con 3 zombis de práctica (3 golpes) que vuelven en rondas; al morir vuelves al inicio. Probado con Playwright (parry, bloqueo, rotura, golpe, muerte, rondas, Arena y dojo intactos) + 33/33 Vitest + e2e verde.",
    nextExactStep:
      "Hito A: (1) ha-5 escenario «Callejón de Duelo» como mapa MAPJ (Blender, tools/blender/stickronin_mapas.py) cargado en startStory en vez de las azoteas; (2) ha-2 enemigo duelista con su combatiente SRStory (postura enemiga que sube al golpearle y al hacerle parry, ejecución 忍殺 al romperla) y ataques 危 (estocada → Mikiri, barrido → salto) con aviso de 0,55 s; (3) ha-1 lock-on (SRStory.selectLockTarget) y animación de guardia editable en editor.html.",
    builtNow: [
      "Fase 0 completa: GDD/Roadmap/handoff, sincronía v1.7, métricas bloqueadas y núcleo engine/story-core.js",
      "Modo STORY dentro de index.html: botón 物 Historia (portada, solo fuera de github.io), startStory/storyStep/storyHurt/storyDie, sin oleadas ni Kago (kgOn false con TRAIN.story)",
      "Guardia 守 + parry 240 ms + bloqueo con barra de postura + guardia rota + Mikiri al esquivar, usando SRStory.resolveIncomingAttack sobre el hurtPlayer real",
      "Acción «guard» en controles: botón táctil #bGuard, tecla L, botón LB (4) del mando y en Ajustes"
    ],
    notBuiltYet: [
      "Postura y ejecución de los ENEMIGOS (ahora solo el jugador tiene postura; los zombis de práctica mueren en 3 golpes)",
      "Ataques 危 (estocada/barrido) y enemigo duelista",
      "Lock-on, gancho híbrido ofensivo, cámara/trauma de SRStory y sectores",
      "Animación propia de guardia (ahora el personaje no cambia de pose al cubrirse; debe hacerse editable en editor.html)",
      "Escenario «Callejón de Duelo» en MAPJ (se usan las azoteas de Arena)",
      "Prueba en el Android de Daniel"
    ],
    warnings: [
      "PROHIBIDO crear páginas/juegos aparte con muñecos de cajas (como el descartado historia.html). El Modo Historia DEBE construirse DENTRO de `index.html` reutilizando el parkour real, el gancho real, las animaciones de katana de Daniel (BUILTIN), los modelos 3D (ZMP/ZM/ZMO), `SUMIE`, `SRSFX`, `SRGore` y `MAPJ`.",
      "El modo vive en el bloque «MODO HISTORIA» de index.html (junto a startDojo). Se aísla con STORY.on y TRAIN.story; startGame y goMenu lo apagan. No meter lógica de Historia en el Survivor fuera de esos enganches (hurtPlayer, bucle de step, hudShow, kgOn).",
      "La vida la sigue llevando hurtPlayer; SRStory solo decide parry/bloqueo/rotura y lleva la postura (P.post se copia de STORY.pc.posture cada paso).",
      "No empezar Hito B (Distrito Piloto) antes de que Daniel valide el Hito A en su Android real.",
      "Solo subir a `dev` (`git push origin dev`); NUNCA hacer push a `main` sin permiso explícito de Daniel."
    ]
  },

  pillars: [
    {
      kanji: "跳",
      title: "Acrobacia vertical y gancho",
      desc: "Tejados, parkour en paredes, saltos, gancho real y combos aéreos sobre el motor existente."
    },
    {
      kanji: "剣",
      title: "Choque de acero y postura",
      desc: "Parry con timing generoso en móvil (~220–250 ms), señales 危/Mikiri y ejecuciones mortales."
    },
    {
      kanji: "影",
      title: "Sigilo y duelos tácticos",
      desc: "Patrullas armadas en azoteas, asesinatos aéreos desde tejados y zonas malditas híbridas."
    },
    {
      kanji: "墨",
      title: "Sumi-e visceral en 2 pulgares",
      desc: "60 % papel, 30 % tinta, 10 % bermellón, golpes que duelen y máx. 4 botones principales en Android."
    }
  ],

  notNow: [
    "Crear un motor o HTML paralelo que ignore el parkour, gancho, modelos 3D o animaciones de `index.html`.",
    "Multijugador en el Modo Historia (Historia es 100 % un jugador; Cacería y Asedio se quedan en Modo Arena).",
    "Otros distritos más allá del Distrito Piloto antes de validar Hito A y Hito B en Android.",
    "Narrativa extensa con diálogos largos o árboles de conversación.",
    "Las 12 armas como armas principales de duelo desde el inicio (primero Katana calibrada + Herramientas Shinobi).",
    "Cartas roguelite Kago o Forja por rarezas RNG dentro del Modo Historia.",
    "Migración a Godot (apuesta firme por Three.js 0.172.0 Web optimizado por sectores)."
  ],

  phases: [
    {
      id: "pre-gdd",
      code: "PRE",
      title: "Diseño y Dirección v2.0 (Grill-Me)",
      subtitle: "Alineación total de visión, combate, mundo, progresión y continuidad multi-agente.",
      status: "done",
      gate: "Aprobado por Daniel el 7 dic 2026.",
      metrics: [
        "GDD vivo y Roadmap con objetivos medibles redactados",
        "Alcance Not Now explícito y compartido entre todos los agentes"
      ],
      tasks: [
        {
          id: "pre-1",
          title: "Cerrar entrevistas Grill-Me (Bloques 1 a 5)",
          tag: "Diseño",
          status: "done",
          owner: "Antigravity + Daniel",
          notes: "Confirmado pivote a Modo Historia estilo Sekiro + congelación de Survivor v1.7 como Modo Arena."
        },
        {
          id: "pre-2",
          title: "Consolidar GDD v2.0 y Roadmap en el wiki",
          tag: "Diseño",
          status: "done",
          owner: "Antigravity",
          notes: "Creados stick-ronin-gdd.md y roadmap.md e indexados en 02-DOCS/wiki/index.md."
        },
        {
          id: "pre-3",
          title: "Crear web del roadmap y contexto multi-agente",
          tag: "Herramientas",
          status: "done",
          owner: "Antigravity",
          notes: "roadmap.html + roadmap-data.js + handoff.md + CLAUDE.md / GEMINI.md / AGENTS.md."
        }
      ]
    },
    {
      id: "fase-0",
      code: "F0",
      title: "Fase 0 · Base Modular y Modo STORY dentro de index.html",
      subtitle: "Proteger la v1.7 como Modo Arena y enchufar los módulos v2.0 sobre el motor real de index.html.",
      status: "done",
      gate: "Modo STORY operativo dentro de index.html con parkour, gancho, ZMP, animaciones BUILTIN y SUMIE reales + 0 regresiones en Arena v1.7.",
      metrics: [
        "0 regresiones en Modo Arena v1.7 (guardado, ranking, Kago, Cacería/Asedio)",
        "100 % reutilización del protagonista ZMP, parkour, gancho, animaciones katana y SUMIE de index.html"
      ],
      tasks: [
        {
          id: "f0-1",
          title: "Sincronizar copia local con v1.7 (main/dev) antes de tocar código",
          tag: "Arquitectura",
          status: "done",
          owner: "Antigravity",
          notes: "Merge limpio de origin/dev (e5bd3f3, v1.7), npm ci y verificación de tests base."
        },
        {
          id: "f0-2",
          title: "Añadir modo STORY seleccionable DENTRO de index.html (sin juego aparte)",
          tag: "Producto",
          status: "done",
          owner: "Claude Code",
          notes: "startStory() en index.html (TRAIN.story, STORY.on): botón 物 Historia en la portada (solo fuera de github.io), ZMP + katana BUILTIN + parkour + gancho + SUMIE + SRSFX reales; sin oleadas, Kago, guardado ni ranking. Arena y dojo comprobados sin cambios."
        },
        {
          id: "f0-3",
          title: "Conectar módulos puros engine/story-core.js sobre el motor real de index.html",
          tag: "Arquitectura",
          status: "done",
          owner: "Claude Code",
          notes: "engine/story-core.js cargado en index.html. SRStory.posture conectado a hurtPlayer (storyHurt) y al bucle (storyStep): guardia, parry 240 ms, bloqueo, postura, rotura y Mikiri. Lock-on, gancho híbrido, cámara y sectores se enchufan en sus tareas del Hito A (ha-1, ha-4, ha-3, hb-2)."
        },
        {
          id: "f0-4",
          title: "Bloquear tabla de métricas físicas (salto, gancho, escalón, anchura de tejado)",
          tag: "Nivel",
          status: "done",
          owner: "Antigravity",
          notes: "Sincronizado en src/story/metrics.js, 02-DOCS/wiki/stack/level-design.md y tools/blender/stickronin_mapas.py."
        }
      ]
    },
    {
      id: "hito-a",
      code: "A",
      title: "Hito A · «Callejón de Duelo» (sobre el motor real de index.html)",
      subtitle: "Probar en Android los 30 segundos clave de combate Sekiro, peso y gancho usando ZMP, parkour y animaciones reales.",
      status: "in_progress",
      gate: "GO / NO-GO: Daniel juega en su Android a 45–60 fps dentro de index.html y confirma que los golpes duelen, el parry responde justo y el gancho/parkour fluyen.",
      metrics: [
        "≥45–60 fps constantes en Android gama media (4–5 enemigos activos)",
        "Parry calibrado en ~220–250 ms + cancelación temprana de ataque",
        ">80 % de ataques 危 y parreables leídos a la primera sin texto"
      ],
      tasks: [
        {
          id: "ha-1",
          title: "Adaptar HUD táctil de index.html en modo STORY (4 botones + Lock-on + Gancho contextual)",
          tag: "Móvil",
          status: "pending",
          owner: "Por asignar",
          notes: "Reutilizar joystick/cámara existentes de index.html con Ataque, Guardia/Parry, Esquiva/Mikiri, Salto y Gancho contextual."
        },
        {
          id: "ha-2",
          title: "Sistema de Postura, Parry generoso (~220–250 ms), cancelación y señales blanco/危 en index.html",
          tag: "Combate",
          status: "in_progress",
          owner: "Claude Code",
          notes: "Hecho del lado del jugador: guardia 守, parry 240 ms con chispas blancas y aturdimiento, bloqueo con barra de postura, guardia rota 崩, Mikiri al esquivar, cancelación al principio del ataque. Falta: postura y ejecución de enemigos, ataques 危 y animación de guardia en editor.html."
        },
        {
          id: "ha-3",
          title: "Elevar Game Feel real sobre SUMIE, trMat y SRSFX («que los golpes duelan») + accesibilidad",
          tag: "Game Feel",
          status: "pending",
          owner: "Por asignar",
          notes: "4 tiers, hit-stop escalado, trauma real, flash negativo en SUMIE, sello hanko, audio ducking y toggles de accesibilidad."
        },
        {
          id: "ha-4",
          title: "Extender el gancho real (findHook/updateHook) a gancho híbrido ofensivo y combo aéreo",
          tag: "Combate",
          status: "pending",
          owner: "Por asignar",
          notes: "Mantener el parkour de paredes y el gancho con cuerda física existentes; sumar enganche a enemigos y combo aéreo."
        },
        {
          id: "ha-5",
          title: "Escenario «Callejón de Duelo» en formato MAPJ (Blender) con 3 enemigos reales (ZM/ZMO) y clips en editor.html",
          tag: "Contenido",
          status: "pending",
          owner: "Por asignar",
          notes: "Usar el formato MAPJ real de Azoteas/Bosque + modelos 3D reales + animaciones editables en editor.html."
        },
        {
          id: "ha-6",
          title: "Validación real en Android (FPS, latencia táctil y playtest silencioso de Daniel)",
          tag: "Móvil",
          status: "pending",
          owner: "Daniel + Agente",
          notes: "Puerta obligatoria Go/No-Go antes de iniciar Hito B."
        }
      ]
    },
    {
      id: "hito-b",
      code: "B",
      title: "Hito B · «Distrito Piloto: Azoteas → Entrada del Bosque»",
      subtitle: "1er gran distrito semiabierto: sigilo, Altares estrictos, 3 misiones visuales y Jefe Samurái.",
      status: "pending",
      gate: "GO / NO-GO: 10–15 min jugables fluidos a 45–60 fps en Android, navegación clara sin texto y Jefe Samurái de 2 fases memorable.",
      metrics: [
        "2–4 min entre Altares · 10–15 min de recorrido base del distrito",
        "≥45–60 fps sostenidos con culling/LOD por sectores y 0 errores Sentry",
        "3 misiones visuales + ≥2 objetivos opcionales + ≥2 cazas repetibles"
      ],
      tasks: [
        {
          id: "hb-1",
          title: "Blockout/Greybox en Blender del Distrito Piloto y prueba de métricas/gancho",
          tag: "Nivel",
          status: "pending",
          owner: "Por asignar",
          notes: "Validar tejados, atajos, transición al Bosque y líneas de visión antes del arte final Sumi-e."
        },
        {
          id: "hb-2",
          title: "Culling / LOD por sectores para mantener 45–60 fps en mapa grande móvil",
          tag: "Móvil",
          status: "pending",
          owner: "Por asignar",
          notes: "Desactivar/simplificar dibujo y física de sectores lejanos sin tirones al cruzar zonas."
        },
        {
          id: "hb-3",
          title: "Altares estrictos estilo Sekiro + Economía de 2 recursos (Esencia / Acero)",
          tag: "Sistemas",
          status: "pending",
          owner: "Por asignar",
          notes: "Descansar/morir regenera patrullas y penaliza Esencia sin gastar; jefes, misiones y atajos persisten."
        },
        {
          id: "hb-4",
          title: "IA híbrida: patrullas humanas con sigilo/alerta + zombis y yokai en límite del Bosque",
          tag: "Combate",
          status: "pending",
          owner: "Por asignar",
          notes: "Cono de visión, asesinatos aéreos desde tejados y al menos 2 yokai adaptados con lectura clara."
        },
        {
          id: "hb-5",
          title: "Implementar las 3 misiones visuales + objetivos opcionales + cazas desde el Altar",
          tag: "Contenido",
          status: "pending",
          owner: "Por asignar",
          notes: "1) Infiltración al Capitán; 2) Purificar límite del Bosque; 3) Guardián y atajo al Jefe."
        },
        {
          id: "hb-6",
          title: "Progresión Historia: ≥2 estilos/técnicas Ryū + ≥2 Herramientas Shinobi + ≥2 sellos discretos",
          tag: "Sistemas",
          status: "pending",
          owner: "Por asignar",
          notes: "Sin RNG de rarezas ni tarjetas Kago; mejoras que añaden verbos reales sin romper el Jefe."
        },
        {
          id: "hb-7",
          title: "Jefe del Distrito Piloto: Maestro Samurái / Rōnin rival (2 fases / 2 sellos rojos)",
          tag: "Contenido",
          status: "pending",
          owner: "Por asignar",
          notes: "Duelo puro de postura, parry, Mikiri y cambio de patrón en 2.ª fase; animaciones en editor."
        }
      ]
    },
    {
      id: "hito-c",
      code: "C",
      title: "Hito C · Puente de Cuenta y Expansión Multi-Distrito",
      subtitle: "Conectar progreso cosmético Historia ↔ Arena, adaptar Ō-oni/Karura y abrir nuevos distritos.",
      status: "pending",
      gate: "Expansión sin superar el presupuesto de memoria WebGL ni bajar de 45–60 fps en Android.",
      metrics: [
        "Perfil compartido Historia ↔ Modo Arena sin cruzar economías",
        "Streaming por sectores estable al conectar Bosque profundo y Templo/Fortaleza"
      ],
      tasks: [
        {
          id: "hc-1",
          title: "Puente de cuenta Historia ↔ Modo Arena (cosméticos, estilos visuales y prestigio)",
          tag: "Sistemas",
          status: "pending",
          owner: "Por asignar",
          notes: "Recompensa jugar a ambos modos manteniendo intacto el equilibrio de cada uno."
        },
        {
          id: "hc-2",
          title: "Re-diseñar Ō-oni y Karura al sistema de postura, ataques 危 y 2+ fases",
          tag: "Contenido",
          status: "pending",
          owner: "Por asignar",
          notes: "Conservar agarre/salto de Ō-oni y monta aérea con gancho de Karura."
        },
        {
          id: "hc-3",
          title: "Conectar siguientes distritos (Bosque profundo y Templo/Fortaleza) con carga por sectores",
          tag: "Nivel",
          status: "pending",
          owner: "Por asignar",
          notes: "Solo tras superar la validación completa del Distrito Piloto."
        },
        {
          id: "hc-4",
          title: "Evaluar entrada curada de 2–3 armas cuerpo a cuerpo estrella (Nitō, Ōdachi, Naginata)",
          tag: "Combate",
          status: "pending",
          owner: "Por asignar",
          notes: "Cada arma con parry, combo aéreo y ejecución propios validados en editor.html."
        }
      ]
    }
  ],

  agentLog: [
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
