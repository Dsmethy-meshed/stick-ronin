/* ============================================================================
   Stick Rōnin 3D · Fuente de verdad del Roadmap y Estado Multi-Agente
   ----------------------------------------------------------------------------
   REGLA PARA TODOS LOS AGENTES:
   - Este archivo alimenta directamente `roadmap.html` (funciona en local file://,
     servidor local y GitHub Pages sin CORS).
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
    engine: "Three.js 0.172.0 Web (Sumi-e + Blender + Editor propio)",
    updatedAt: "2026-12-08 00:24",
    updatedBy: "Antigravity (Fase 0 completa + Hito A jugable con Game Feel Sumi-e)",
    activePhaseId: "hito-a",
    summary:
      "Fase 0 completada (100 %). Primer prototipo jugable del Hito A («Callejón de Duelo») en historia.html + engine/story-alley.js con estela Sumi-e, remate en picado, manteo de cornisas, audio ducking real y 60 FPS en móvil simulado (0 errores). Subido a dev listo para prueba real en Android."
  },

  handoff: {
    whereWeLeftOff:
      "Fase 0 cerrada al 100 % y Hito A («Callejón de Duelo») jugable y subido a rama dev: controles táctiles 2 pulgares, parry/Mikiri/危, estela de pincelada Sumi-e en katana, remate aéreo en picado con onda, manteo en bordes de tejado, audio ducking real en SRSFX y 3 rivales (Ashigaru, Vigía en tejado, Samurái 2 fases). 33/33 tests Vitest + Playwright 0 errores a 60 FPS en 412×915 CPU ×4 + regresión completa Arena/editores en verde.",
    nextExactStep:
      "1) Que Daniel pruebe historia.html y roadmap.html en su Android real desde dev para recoger sensaciones de tacto/parry/gancho (ha-6). 2) Según feedback: integrar modelos 3D reales (ZMP/ZM o props del callejón modelados en Blender vía MCP), exponer clips de parry/ejecución en editor.html y cerrar los ajustes finales de Hito A antes de abrir Hito B (Distrito Piloto).",
    builtNow: [
      "Copia local sincronizada con v1.7 (merge limpio de origin/dev e5bd3f3 + npm ci + regresión E2E Arena/editores en verde)",
      "Métricas físicas y de combate bloqueadas en src/story/metrics.js, 02-DOCS/wiki/stack/level-design.md y tools/blender/stickronin_mapas.py",
      "Núcleo modular puro del Modo Historia (src/story/{metrics,posture,hook,camera,sectors,controls,index}.js → engine/story-core.js, 9.8 KB) con 8 tests unitarios en tests/unit/story-core.test.js",
      "Selector limpio Modo Historia vs Modo Arena (v1.7) en index.html + acceso dev a roadmap.html",
      "Prototipo jugable completo del Hito A («Callejón de Duelo») en historia.html + src/story/alley-runtime.js (→ engine/story-alley.js, 33.0 KB): 2 pulgares + menú único ☰, 3 rivales (Ashigaru, Vigía en tejado, Samurái 2 fases), gancho híbrido con manteo en tejado, combo aéreo + remate en picado con onda, estela Sumi-e de katana, parry/Mikiri/危, flash negativo Sumi-e, sellos hanko y audio ducking real en SRSFX",
      "Suite E2E Playwright (tests/e2e/verify-story.mjs) verificada con 0 errores y 60 FPS en móvil 412×915 CPU ×4"
    ],
    notBuiltYet: [
      "Integración de modelos 3D reales (ZMP/ZM o arquitectura Sumi-e refinada en Blender MCP) en historia.html",
      "Exponer las nuevas animaciones de parry, Mikiri y ejecución mortal en editor.html",
      "Validación en Android real de Daniel (Puerta Go/No-Go ha-6)",
      "Hito B: Distrito Piloto (Azoteas → entrada del Bosque), Altares estrictos, 3 misiones visuales y Jefe Samurái completo",
      "Hito C: puente de cuenta Historia ↔ Arena, Ō-oni/Karura con postura y distritos adicionales"
    ],
    warnings: [
      "Subido solo a rama `dev` (`git push origin dev`); NUNCA hacer push a `main` sin permiso explícito de Daniel.",
      "El sandbox de PowerShell no monta la unidad F:, por lo que los comandos node/npm/git sobre f:\\STICKRONIN requieren ejecutarse fuera del sandbox.",
      "No tocar ni ampliar mecánicas del Survivor v1.7 (queda congelado como Modo Arena / Arcade).",
      "No empezar el mapa del Distrito Piloto (Hito B) antes de que Daniel valide el «Callejón de Duelo» (Hito A) en su Android real."
    ]
  },

  pillars: [
    {
      kanji: "跳",
      title: "Acrobacia vertical y gancho",
      desc: "Tejados, ramas, saltos, gancho a anclajes y gancho ofensivo hacia enemigos con combos aéreos."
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
      title: "Fase 0 · Base Modular y Congelación de Arena (v1.7)",
      subtitle: "Proteger la v1.7 como Modo Arena estable y preparar módulos limpios + métricas fijas.",
      status: "done",
      gate: "SUPERADO: Arena v1.7 intacta + engine/story-core.js con 33/33 tests verdes + métricas bloqueadas.",
      metrics: [
        "0 regresiones en Modo Arena v1.7 (guardado, ranking, Kago, Cacería/Asedio)",
        "Métricas de jugador/salto/gancho/tejado cerradas en código, wiki y Blender"
      ],
      tasks: [
        {
          id: "f0-1",
          title: "Sincronizar copia local con v1.7 (main/dev) antes de tocar código",
          tag: "Arquitectura",
          status: "done",
          owner: "Antigravity",
          notes: "Merge limpio de origin/dev (e5bd3f3, v1.7), npm ci y verificación de los 25 tests base."
        },
        {
          id: "f0-2",
          title: "Añadir selector de modo limpio: Modo Historia (prototipo) vs Modo Arena (v1.7)",
          tag: "Producto",
          status: "done",
          owner: "Antigravity",
          notes: "Botón #bStory en showTitle() de index.html hacia historia.html aislada + acceso a roadmap.html en dev."
        },
        {
          id: "f0-3",
          title: "Separar módulos base del nuevo modo (combate, postura, cámara, controles, sectores)",
          tag: "Arquitectura",
          status: "done",
          owner: "Antigravity",
          notes: "src/story/{metrics,posture,hook,camera,sectors,controls,index}.js → engine/story-core.js (9.8 KB) + 8 tests unitarios."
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
      title: "Hito A · «Callejón de Duelo» (Vertical Slice de Combate y Feel)",
      subtitle: "Probar en Android los 30 segundos clave de combate Sekiro, peso y gancho antes del mapa grande.",
      status: "in_progress",
      gate: "GO / NO-GO: Daniel juega en su Android a 45–60 fps y confirma que los golpes duelen, el parry responde justo y el gancho fluye.",
      metrics: [
        "≥45–60 fps constantes en Android gama media (4–5 enemigos activos)",
        "Parry calibrado en ~220–250 ms + cancelación temprana de ataque",
        ">80 % de ataques 危 y parreables leídos a la primera sin texto"
      ],
      tasks: [
        {
          id: "ha-1",
          title: "Controles táctiles de 2 pulgares (4 botones + Lock-on inteligente + Gancho contextual)",
          tag: "Móvil",
          status: "in_progress",
          owner: "Antigravity",
          notes: "Implementado y validado en 412×915 (historia.html, menú único ☰ y sigilo sobre joystick). Falta prueba táctil real de Daniel."
        },
        {
          id: "ha-2",
          title: "Sistema de Postura, Parry generoso (~220–250 ms), cancelación y señales blanco/危",
          tag: "Combate",
          status: "in_progress",
          owner: "Antigravity",
          notes: "Lógica verificada con Vitest (240 ms parry, 140 ms cancel, Mikiri y salto de barrido) y activa en Callejón. Falta sonido grave propio de 危 y ajuste fino en combate."
        },
        {
          id: "ha-3",
          title: "Capas de Game Feel («que los golpes duelan») + accesibilidad",
          tag: "Game Feel",
          status: "in_progress",
          owner: "Antigravity",
          notes: "4 tiers, hit-stop, trauma en tiempo real, flash negativo Sumi-e, estela de pincelada Sumi-e, sellos hanko, chispas, audio ducking real en SRSFX y toggles listos. Falta ajuste fino tras prueba en Android real."
        },
        {
          id: "ha-4",
          title: "Gancho híbrido (anclajes de tejado + gancho ofensivo a enemigos) y combo aéreo",
          tag: "Combate",
          status: "in_progress",
          owner: "Antigravity",
          notes: "Anclajes con manteo limpio en tejado, gancho ofensivo, asesinato aéreo, micro-suspensión aérea y remate en picado con onda operativos. Falta prueba de fluidez en Android real."
        },
        {
          id: "ha-5",
          title: "Montar escenario «Callejón de Duelo» con 3 enemigos de prueba y animaciones en editor",
          tag: "Contenido",
          status: "in_progress",
          owner: "Antigravity",
          notes: "Blockout 3D Sumi-e con 2 alturas, Torii, Ashigaru, Vigía en tejado y Samurái 2 fases jugable. Falta integrar modelos 3D / piezas Blender y exponer clips en editor.html."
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
      date: "2026-12-08 00:24",
      agent: "Antigravity (Gemini)",
      phase: "F0 → A",
      done:
        "Completó Fase 0 al 100 % (merge limpio de origin/dev v1.7, métricas bloqueadas en código/wiki/Blender, núcleo modular engine/story-core.js con 33/33 tests Vitest y selector Modo Historia vs Arena en index.html) y construyó el prototipo jugable del Hito A («Callejón de Duelo») en historia.html + engine/story-alley.js con estela Sumi-e, remate en picado, manteo de tejado, audio ducking real y 60 FPS (0 errores) en Playwright móvil 412×915 + regresión completa de Arena y editores en verde. Subido a rama dev.",
      notDone:
        "Pendiente integrar modelos 3D reales (ZMP/ZM o props Blender MCP) en historia.html, exponer clips de parry/ejecución en editor.html y pasar la prueba real de Daniel en Android (ha-6) antes de abrir Hito B.",
      files: [
        "src/story/metrics.js",
        "src/story/posture.js",
        "src/story/hook.js",
        "src/story/camera.js",
        "src/story/sectors.js",
        "src/story/controls.js",
        "src/story/index.js",
        "src/story/alley-runtime.js",
        "engine/story-core.js",
        "engine/story-alley.js",
        "historia.html",
        "index.html",
        "scripts/build-engine.mjs",
        "tools/blender/stickronin_mapas.py",
        "02-DOCS/wiki/stack/level-design.md",
        "tests/unit/story-core.test.js",
        "tests/e2e/verify-story.mjs",
        "roadmap-data.js",
        "02-DOCS/wiki/gdd/handoff.md"
      ]
    },
    {
      date: "2026-12-07 23:55",
      agent: "Antigravity (Gemini)",
      phase: "PRE",
      done:
        "Cerró el Grill-Me v2.0 con Daniel; redactó GDD y Roadmap; creó la web interactiva Sumi-e del roadmap (roadmap.html + roadmap-data.js) y actualizó el contexto multi-agente.",
      notDone:
        "No se modificó código del juego (index.html / editor.html). Queda pendiente sincronizar la copia local con v1.7 antes de empezar Fase 0.",
      files: [
        "02-DOCS/wiki/gdd/stick-ronin-gdd.md",
        "02-DOCS/wiki/gdd/roadmap.md",
        "02-DOCS/wiki/gdd/handoff.md",
        "roadmap.html",
        "roadmap-data.js",
        "CLAUDE.md",
        "GEMINI.md",
        "AGENTS.md",
        "02-DOCS/wiki/index.md"
      ]
    }
  ]
};
