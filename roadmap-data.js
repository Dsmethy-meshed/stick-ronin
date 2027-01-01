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
   - HOJA DE RUTA v4 (22 dic 2026): R0 ciudad, R1 editor, R2 animaciones,
     R3 dificultad, R4 rendimiento, R5 después. El cómo de cada tarea está en
     `02-DOCS/wiki/planes/que-se-sienta-bien.md`.
   - `handoff.builtNow` y `notBuiltYet` son listas de textos, no de objetos.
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
    baseline: "v1.15 publicada en main (1 ene 2027)",
    engine: "Three.js 0.172.0 Web (index.html + Sumi-e + Blender + Editor)",
    updatedAt: "2027-01-02 00:30",
    updatedBy: "Claude Code — los 10 errores de Sentry",
    activePhaseId: "r2-animaciones",
    summary: "Hoja de ruta v4. Daniel siente el juego muy fácil y soso, y el editor no funciona bien. Orden: ciudad, editor, animaciones, dificultad y rendimiento. Nada de contenido nuevo hasta cerrar la dificultad. Detalle y mediciones en 02-DOCS/wiki/planes/que-se-sienta-bien.md."
  },

  handoff: {
    whereWeLeftOff: "Los 10 errores abiertos en Sentry tienen arreglo, están publicados en la v1.15 y marcados como resueltos en Sentry: el juego no arranca con archivos de versiones distintas, la Mesa AR no se congela al escanear la sala y sin gráficos 3D sale un aviso. El cargado del Tekkō Kudaki es un puño de piedra enorme que sale volando, se lleva a los que pilla y revienta. El especial del Tekkō Kudaki ya no es un agarre: arrastra a un zombi, se lleva a los que cruza y cae sobre todos. Hay otra arma de prueba en dev, el Tekkō Kudaki: puños que rompen el suelo, inspirados en las luchadoras de Lost Ark (falta que Daniel la juegue). Hay un arma nueva de prueba en dev, la Katana Ryūsui: la katana repetida con los golpes de un vídeo que mandó Daniel (falta que la juegue). La v1.12 está publicada en main: en la web oficial vienen encendidos el protagonista 3D, la niebla y los ojos rojos de los enemigos. La v1.10 llevó todo lo de dev; lo que abajo pone «en dev» ya está también en main. Las Islas de los cerezos están al atardecer, los molinos giran dentro del agua y los huertos se rompen; romperlos todos da un cofre de oro (en dev, falta que Daniel lo juegue). La sala tiene «Jugar cerca», que conecta directos dos móviles en la misma wifi (en dev, falta probarlo con móviles). El invitado del Asedio ya no ve volar a los enemigos, sus golpes cuentan al instante y ve las transformaciones del compañero (en dev, probado con red mala simulada, falta en móviles). En las salas ya se ven los ataques, los efectos y las bajas del compañero (en dev, sin probar con dos móviles de verdad). Todos los sonidos menos los cortes de espada están rehechos con grabaciones casi sin tocar (en dev; ninguna persona los ha oído). Las salas conectan con datos móviles, con 1 contra 1 y todos contra todos en los cinco mapas, y el Asedio deja elegir mapa, dificultad y de 1 a 4 jugadores, solo o con amigos (en dev, sin probar con dos móviles de verdad). Cada bicho tiene voz, las pisadas cambian con el suelo y los tajos, la sangre y los impactos están rehechos (en dev, sin probar en un móvil de verdad). Las sombras se rehacen una imagen sí y otra no, sin que se note, y las Islas de los cerezos tienen niebla clara de día (en dev, sin probar en un móvil de verdad). El bosque de sakura es ahora las Islas de los cerezos: cuatro islas sobre las nubes con vacío de verdad y árboles rehechos (en dev, sin probar en un móvil de verdad). Sonido: en las hordas hay tope de voces y el peligro se oye siempre; los avisos, premios y menús ya no comparten sonido con tu carga (en dev). Las grabaciones siguen siendo las de antes hasta que Daniel elija estilo. El rōnin tiene peso al moverse: gira con inercia y la cabeza y el pecho se adelantan (en dev, sin probar en Android; ?peso=0 deja el giro de antes). En la Mesa AR ya se ven los efectos nuevos, la noche de niebla y los ojos rojos, y pesan menos (en dev, sin probar en gafas de verdad). La lógica del juego cuesta entre un 11 y un 47 % menos por paso, con la partida idéntica, y la niebla se queda abajo al subir a un tejado (en dev). Hay una ambientación nueva para probar: noche con niebla, efectos que brillan y ojos rojos en todos los enemigos; se apaga en Ajustes (en dev). Los efectos de todas las armas siguen las láminas de Daniel y las doce armas tienen modelo e icono nuevos, igual que lo que se lanza, las armas del suelo y el kanabō del Ō-oni (en dev). En la ofuda los talismanes giran a tu alrededor: el básico los lanza, el que acierta vuelve y la rareza da más y con más seguimiento (en dev). La montura se acaba al básico 3, 4, 5 o 6 según la rareza, que la lanza contra el enemigo, o al acabar el tiempo: 8 s en Legendaria, antes sin límite (en dev). El especial de la ofuda monta un animal de papel distinto por dios, con el rōnin sentado (en dev). Arreglados el joystick que se quedaba empujando en iPhone y la grulla que no acababa al abrir el menú (en dev). La ofuda lanza figuras de papel, una por dios, con el borde de su rareza (en dev). El arma suelta destellos según su rareza y su afilado, y la legendaria Divina y la Terrorífica tienen efectos propios (en dev). Los efectos dejan ver la pelea y cada acción sale del color de su bendición (en dev). Todos los efectos están rehechos en tinta, con el estilo de la lámina de Daniel, iguales en el juego y en el editor (en dev). Las ocho armas cuerpo a cuerpo tienen posturas de carga, golpes cargados y picados nuevos (en dev). El yumi dispara con cuerpo de arquero, con la arquera de Lost Ark como referencia (en dev). El rōnin tiene cuerpo y manos nuevos que se doblan bien, y combos nuevos en las siete armas cuerpo a cuerpo (en dev). La katana tiene tres tajos nuevos, exagerados y sin postura congelada, para que Daniel los pruebe en dev. El rōnin anda por las paredes y sube solo a los tejados (en dev, a petición de Daniel). Fase R2 empezada en dev. Recibir un golpe tiene postura propia según la dirección y la fuerza, y la estela de la espada sale curva. R1 cerrada por Daniel.",
    nextExactStep: "Que Daniel, con las gafas y la web oficial (v1.15), pause en la Mesa AR, pulse «Volver a escanear la habitación» y diga si ya no se congela. Que Daniel diga cómo ve en su móvil la v1.14: el salto de obstáculos, la pared, la sombra y la tinta de noche. Que Daniel pruebe el Tekkō Kudaki en el dojo (Elegir arma, la última) y diga si el puño de piedra llega lo bastante lejos y si la carrera del arrastre se queda corta o larga. Que Daniel pruebe la Katana Ryūsui en el dojo (Elegir arma, la última) y diga si el combo se parece al vídeo y qué golpe cambiaría. Que Daniel abra la web oficial en su Android y diga si va fluida y si ve bien a los enemigos de noche. Que Daniel vaya a la isla de los huertos y diga si le gustan la luz y cómo se rompen las plantas. Que Daniel comparta su wifi con su amigo, toque «Jugar cerca» y diga cuántos milisegundos salen. Que Daniel y su amigo repitan el Asedio con Daniel de invitado. Que Daniel y su amigo abran la misma versión de dev y digan si ya se ve todo y si va más suave. Que Daniel oiga las voces en el dojo y diga cuáles no le gustan. Que Daniel pruebe una sala y un Asedio entre dos móviles (T8 de 02-DOCS/wiki/ftd/salas-online.md). Que Daniel juegue en dev y diga qué voces o sonidos no le gustan y si los efectos van por buen camino. Que Daniel vea las islas con niebla (dojo → «Ir a las islas») y diga si la quiere más suave o más densa, y si nota algo raro en las sombras en su Android. Que Daniel juegue las Islas de los cerezos (dojo → «Ir a las islas») y diga qué árbol, isla o puente retocar y si caer se siente justo. Que Daniel compare en su Android el giro con peso y con ?peso=0, y diga si le molesta al esquivar. Después, arranque y media vuelta con animación propia (r2-10, fases 2 y 3). Que Daniel pruebe la Mesa AR en las Quest con ?ardebug=1 y diga los fps y si la noche y los efectos se ven bien. Que Daniel juegue en su Android a la oleada 6 y a la 15 y diga si va más fluido, y si le gusta que la niebla se quede abajo. Que Daniel pruebe la noche de niebla en el móvil y diga si la quiere fija, solo para algunos mapas o fuera, y si va fluida. Sigue pendiente: que vea los modelos y los efectos nuevos de cada arma y diga cuál retocar, que pruebe la ofuda (si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos) y el joystick en el iPhone que fallaba. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).",
    builtNow: [
      "2026-12-31 · Claude Code: En main (v1.14), el rōnin salta los obstáculos sin perder velocidad, corre agachado por la pared, hace sombra de cuerpo entero y la tinta se ve también de noche.",
      "2026-12-31 · Claude Code: El rōnin lleva un sombrero de paja grande, hombros con músculo y un dibujo más de tinta. El sombrero se quita en Ajustes, Gráficos.",
      "2026-12-31 · Claude Code: Al compartir el enlace del juego sale una imagen con título y frase, y la pestaña lleva icono, en dev. Falta pasarlo a main para que se note.",
      "2026-12-31 · Claude Code: La bufanda del rōnin choca con el cuerpo y nace de un pañuelo al cuello, en dev. Antes hasta un 24 % de la tela quedaba dentro del cuerpo; ahora, 0,2 % como mucho.",
      "2026-12-30 · Claude Code: Puño de piedra en dev, nuevo cargado del Tekkō Kudaki: las rocas forman un puño enorme en tu mano, sale volando, se lleva a los que pilla y revienta. Pega parecido al de antes.",
      "2026-12-30 · Claude Code: Arrastre en dev, nuevo especial del Tekkō Kudaki: corre con un zombi cogido, empuja a los que cruza, salta girando y cae sobre todos. Se guía con el joystick.",
      "2026-12-30 · Claude Code: Tekkō Kudaki en dev, arma 14: 5 golpes que van a más, cargado que rompe el suelo en línea, caída con el puño y agarre con estallido. Se editan en el editor.",
      "2026-12-29 · Claude Code: Katana Ryūsui en dev, arma 13: combo de 7 tajos, combo aéreo de 4 cortes al soltar la carga y picado, sacados de un vídeo de Daniel. Se editan en el editor.",
      "2026-12-29 · Claude Code: v1.12 publicada en main: ojos rojos de los enemigos encendidos de serie en la web oficial.",
      "2026-12-29 · Claude Code: v1.11 publicada en main: protagonista 3D y noche de niebla encendidos de serie en la web oficial.",
      "2026-12-29 · Claude Code: v1.10 publicada en main: Islas de los cerezos, armas, efectos y sonido rehechos, andar por las paredes, ofuda con monturas y salas con amigos.",
      "2026-12-29 · Claude Code: Islas de los cerezos: atardecer con sombras largas, molinos movidos por la cascada y 135 plantas que se rompen al pisarlas o golpearlas. Romperlas todas da un cofre de oro por partida.",
      "2026-12-29 · Claude Code: «Jugar cerca» en la sala: dos móviles en la misma wifi se conectan directos, sin pasar por internet, y vuelven solos si se separan.",
      "2026-12-28 · Claude Code: Asedio entre amigos con mala red: enemigos del invitado sin vuelos, golpes que reaccionan al instante, y transformaciones, fusión y arma mejorada del compañero a la vista. Prueba nueva con retraso y tirones.",
      "2026-12-28 · Claude Code: En las salas se ve lo que hace el compañero: ataques, estelas, disparos, poderes, sonidos y bajas, con el modelo del rōnin y su bufanda de color. El relevo repite lo que se pierde.",
      "2026-12-28 · Claude Code: Asedio entre amigos en la sala, de 2 a 4 móviles, con aliados en los huecos. Manda el anfitrión; las bajas cuentan para todos y cada uno tiene su botín, sus cartas y su forja. Los enemigos calculan un camino por jugador.",
      "2026-12-28 · Claude Code: 157 sonidos rehechos (voces, pisadas, golpes, avisos y menús) con grabaciones casi sin tocar, elegidas escuchándolas con modelos de IA en el PC. Los cortes de espada y los efectos visuales no cambian.",
      "2026-12-28 · Claude Code: Salas online que conectan con datos móviles por un relevo cifrado y vuelven solas tras un corte. 1 contra 1 y todos contra todos en los cinco mapas, Asedio con mapa, dificultad y 1-4 jugadores, y milisegundos de cada uno en la sala.",
      "2026-12-28 · Claude Code: Voces para los 18 monstruos, los zombis y las arañas; pisadas de adoquín, madera, tierra y agua; el resto de sonidos, nuevos, menos los cortes de espada. Tajo de tinta negra con filo blanco, fogonazo al acertar y mucha menos sangre. Mismo daño y mismo ritmo.",
      "2026-12-27 · Claude Code: Sombras del sol una imagen sí y otra no: se ven igual y ahorran hasta 2,3 ms por imagen en un móvil simulado. Las Islas de los cerezos tienen niebla clara de día, que rebosa por los bordes; también en la Mesa AR.",
      "2026-12-27 · Claude Code: Islas de los cerezos, mapa nuevo con la lámina de Daniel: aldea, pagoda, huertos y un árbol casa con dos balcones, unidos por puentes. Caer quita un 10 % de vida; los enemigos que tiras al vacío mueren. Sustituye al bosque de sakura.",
      "2026-12-27 · Claude Code: Peso al moverse: el giro coge y suelta velocidad, la cabeza y el pecho se adelantan, el cuerpo se tumba en la curva y los pies patinan menos.",
      "2026-12-27 · Claude Code: Mesa AR: los efectos nuevos se ven en las gafas (salían 45 veces más grandes y se recortaban), con noche de niebla y ojos rojos en los cinco mapas. Más ligeros: las armas del suelo, en 2 llamadas de dibujo.",
      "2026-12-27 · Claude Code: Lógica del juego más ligera: un 45 % menos por paso en la ciudad y un 33-40 % en el bosque, con la partida idéntica. La niebla se queda en la calle cuando subes a un tejado.",
      "2026-12-27 · Claude Code: Las armas del suelo son su silueta, del color de la rareza. Se reconocen de lejos, de día y de noche.",
      "2026-12-27 · Claude Code: Noche de niebla, una ambientación opcional: niebla con volumen en los cinco mapas, efectos, faroles y lava que alumbran, y ojos rojos en todos los enemigos. Interruptores en Ajustes. Mismo daño y mismo ritmo.",
      "2026-12-27 · Claude Code: Modelo nuevo de las otras once armas, con el estilo del kanabō. El nitō ya tiene sus propias espadas. Estrellas, kunai, flechas y hoces tienen forma. Iconos a juego. Mismo largo y mismos golpes.",
      "2026-12-27 · Claude Code: Kanabō nuevo del Ō-oni, con el estilo del rōnin: hierro oscuro, pinchos claros y mango rojo. Mismo largo y mismos golpes.",
      "2026-12-27 · Claude Code: Efectos de cada arma como en las láminas de Daniel: arcos abiertos con el filo que quema, un remate por rareza y una firma por arma. Kanabō con modelo nuevo. Yumi, tanegashima y shuriken estrenan estela. Mismo daño y mismo ritmo.",
      "2026-12-27 · Claude Code: Los zombis corpulentos ya no se quedan empujando una esquina (farol del puerto y 14 esquinas de la ciudad, el bosque y el eclipse).",
      "2026-12-27 · Claude Code: La bandada de la ofuda: 3, 4, 5 o 6 talismanes girando según la rareza, que salen con el básico y vuelven si aciertan. Más seguimiento y más básicos montado cuanto mejor es el arma. La Legendaria deja de ser la más rota.",
      "2026-12-27 · Claude Code: Monturas de papel en el especial de la ofuda: dragón, corcel, león, ciervo, jabalí, conejo, carpa y zorro según el dios, y grulla nueva sin dios. Rōnin sentado, aura y explosión de su color. Mismo vuelo y mismo daño.",
      "2026-12-26 · Claude Code: Talismanes de papel: la ofuda lanza una figura distinta por dios, con el borde de su rareza y la estela de su bendición. Divina, fénix de oro; Terrorífica, cuervo con ojos en la estela. Mismo daño y mismo ritmo.",
      "2026-12-26 · Claude Code: Destellos del arma: común nada, rara azules, épica morados, legendaria dorados y del color de la bendición. Mejor afilada, más destellos. La legendaria Divina abre una corona de rayos y la Terrorífica abre ojos en la estela.",
      "2026-12-26 · Claude Code: Efectos más transparentes, que se aclaran solos cuando hay muchos. Ataque, cargado, especial, dash y esquiva perfecta salen del color de su bendición, y el filtro de papel ya no los vuelve grises. Ondas de jefe siempre rojas.",
      "2026-12-25 · Claude Code: Efectos rehechos en tinta con la lámina de Daniel: estelas, golpes, sangre, ondas, poderes, estados, avisos y momentos grandes. Mismo daño y mismo alcance. El editor enseña los mismos. Ya no se descarga Effekseer.",
      "2026-12-25 · Claude Code: Golpes cargados y en el aire de las ocho armas cuerpo a cuerpo: postura de carga, golpe que sale de ella y picado que acaba agachado. 23 animaciones en el editor. Mismo daño y mismo ritmo. Las rodillas no se doblan al revés al levantarse.",
      "2026-12-25 · Claude Code: Yumi con cuerpo de arquero: de perfil, tres ráfagas distintas, cargado con retroceso, tiro en el aire, cuerda tirada de verdad y tronco que apunta mientras corres. Mismas flechas y mismo ritmo.",
      "2026-12-25 · Claude Code: Cuerpo del rōnin rehecho: malla y pesos nuevos, puños que agarran el mango, muñeca y codo naturales. Combos nuevos en maza, nitō, ōdachi, naginata, tekkō, kusarigama y kama con Lost Ark como referencia; cada mano sigue su propio recorrido.",
      "2026-12-25 · Claude Code: Katana exagerada: los tres tajos acaban abajo y abiertos, el tercero salta al girar, y el cuerpo sigue vivo tras el golpe hasta que haces algo. Mismo ritmo, distancia y enemigos alcanzados. El editor encuadra las zancadas largas.",
      "2026-12-24 · Claude Code: Andar por las paredes: corre por los muros con aguante, sube solo a bordes y tejados, ya no clava la espada; mejoras Pies de gato y Paso de sombra en el árbol; ventana bajo los aleros con el aro entero.",
      "2026-12-15 · Claude Code: Campaña 2: despertar de armas (12 evoluciones), Fragua volcánica con Shuten-dōji, Puerto Fantasma con cangrejo y Umibōzu, calamidad y altar, poder visible. Todo en dev con pruebas en verde.",
      "2026-12-14 · Antigravity (Gemini): Auditoría multi-agente de 5h en dev + bot Playwright (tests/e2e/playtest-bot.mjs) + catálogo de 20 bugs (B-01..B-20) + Plan Maestro «2.ª Campaña por venir» (02-DOCS/wiki/planes/segunda-campana.md y fase C2 en roadmap-data.js).",
      "2026-12-10 · Claude Code: Mesa AR 卓 (Meta Quest 3): el mapa como diorama sobre tu mesa en realidad mixta (WebXR immersive-ar), jugado con los mandos del Quest; HUD y menús en la mesa; engine/xr-table.js (SRXR).",
      "2026-12-10 · Claude Code: Lobo 狼 (okami) como enemigo: manadas de 2-3 desde la oleada 6 que te rodean y saltan a morder de uno en uno con aviso 危; modelo ZMW, pose procedural con agazapado, salto y mordisco (IK con polos), muerte de lado con ceniza y botón en el dojo.",
      "2026-12-10 · Claude Code: Hero VFX 墨: SRVFX sobre EffekseerForWebGL 1.80.8 (local, MIT), 10 efectos Sumi-e (ejemplos CC0 recoloreados) en 忍殺, 体幹, 避, Raijin, especiales, Henge, cofres, remates 危 y muertes de jefe; dentro del destino de SUMIE.",
      "2026-12-09 · Claude Code: Menas en las paredes de las terrazas, sin baliza, acumulables entre oleadas (tope 10) y con botín variado.",
      "2026-12-09 · Claude Code: Ciudad: terrazas deformadas (roca e ishigaki), suelo con textura y losas, 13 objetos pequeños de Blender repartidos por el pueblo.",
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
      "Editor: pestañas comunes con shaders.html y modelo.html, aviso de cambios sin guardar en modelo.html y acceso desde el juego (A4-A6 de sdd/specs/editor-navegacion.md)",
      "R2: cámara más cerca (r2-7) y golpes con niveles (r2-8)",
      "R3: enemigos que alcanzan a quien corre y tope al poder del árbol",
      "Medir fps en el Android de Daniel",
      "Hoja de equilibrio sin actualizar"
    ],
    warnings: [
      "Los ?v= de las páginas y la primera línea de cada archivo los pone `npm run sellar` (lo pasa solo build:engine). Nunca a mano; si falla tests/unit/sello.test.js, es que falta sellar.",
      "El Modo Historia está DESCARTADO (Daniel, 8 dic 2026). No volver a crearlo; sus piezas se reciclan en la Arena.",
      "Menos botones: no añadir botones nuevos al HUD táctil sin hablarlo con Daniel.",
      "engine/story-core.js sigue en el repo (sin cargar en index.html) solo como librería de postura/ejecución reutilizable.",
      "Solo subir a `dev` (`git push origin dev`); NUNCA hacer push a `main` sin permiso explícito de Daniel.",
      "No añadir mapas, jefes ni armas hasta cerrar R3 (hoja de ruta v4).",
      "Casi todas las fases tocan index.html: un worktree cada vez, no en paralelo.",
      "Las cifras marcadas como propuesta en el plan las confirma Daniel.",
      "engine/*.js se genera desde src/engine con npm run build:engine: no lo edites a mano."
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
    "Mapas, jefes y armas nuevos hasta cerrar R3.",
    "Modo Historia / brawler estilo Sekiro (descartado el 8 dic 2026).",
    "Botones nuevos en el HUD táctil (guardia, fijar objetivo…): se busca menos botones, no más.",
    "Publicar en tienda (Play Store) hasta cerrar combate, contenido y rendimiento.",
    "Migrar a Godot u otro motor.",
    "Arañas, Ōmukade y montar a Karura en el Asedio entre amigos."
  ],

  phases: [
    {
      id: "r0-ciudad",
      code: "R0",
      title: "La ciudad no te atasca",
      subtitle: "Dos fallos que dejan oleadas sin final, y la v1.9.",
      status: "done",
      gate: "Ninguna oleada se queda colgada en 20 partidas de robot, y Daniel da el visto bueno a la v1.9.",
      metrics: [
        "0 casos bajo el suelo en 300 recorridos",
        "0 oleadas colgadas en 20 partidas"
      ],
      tasks: [
        {
          id: "r0-1",
          title: "El jugador no acaba nunca bajo el suelo",
          tag: "Fallo",
          status: "done",
          owner: "Claude Code",
          notes: "Arreglado. Si un cuerpo queda encajado entre muros vuelve a su última posición válida; nunca baja del suelo ni entra en la terraza que pisa. Red de seguridad: por debajo de -0,6 vuelve al último sitio bueno. Prueba: node tests/e2e/verify-ciudad.mjs."
        },
        {
          id: "r0-2",
          title: "Los enemigos rodean la escalera del castillo",
          tag: "Fallo",
          status: "done",
          owner: "Claude Code",
          notes: "Arreglado. Quien deja de avanzar calcula un camino de verdad (PHYS.navTo/navNext/navLine) y rodea el obstáculo; el rescate wStuck cuenta como atascado a quien está cerca pero con un muro en medio. Quien trepa un muro lo corona antes de lanzarse. Prueba: ONLY=camino node tests/e2e/verify-ciudad.mjs."
        },
        {
          id: "r0-3",
          title: "Robot de pruebas que funcione en cualquier máquina",
          tag: "Pruebas",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho. El robot busca Chrome por variable, instalado o el de Playwright; juega sin dibujar, corre en círculos y avisa si una oleada se cuelga 150 s. En Linux solo comprobado con prueba unitaria."
        },
        {
          id: "r0-4",
          title: "Arreglar las pruebas que fallan a veces",
          tag: "Pruebas",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho. Fragua y contratos fallaban por la propia prueba: el juego seguía corriendo entre comprobaciones, la oleada vacía abría la forja y el zombi de prueba salía a veces acorazado. También la de la Mesa AR (un golpe apartaba al jugador del arma) y dos unitarias que tardaban más de 5 s."
        },
        {
          id: "r0-5",
          title: "Probar la Campaña 2 en Android y publicar la v1.9",
          tag: "Publicar",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho. Daniel, 23 dic: «Publicalo todo en main también». v1.9 publicada. Ficha: 02-DOCS/wiki/ftd/publicar-v1-9.md."
        }
      ]
    },
    {
      id: "r1-editor",
      code: "R1",
      title: "El editor enseña lo que hace el juego",
      subtitle: "Primero que sea fiel; después, que sea cómodo con el dedo.",
      status: "done",
      gate: "Daniel retoca un ataque en su Android y en el juego se ve igual.",
      metrics: [
        "Menos de 1 cm entre editor y juego (hoy hasta 84 cm)",
        "Tocar un punto no mueve nada",
        "El muñeco ocupa al menos el 55 % de la pantalla (hoy 31–35 %)"
      ],
      tasks: [
        {
          id: "r1-1",
          title: "Un solo reproductor de animaciones para editor y juego",
          tag: "Editor",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho: un solo reproductor (engine/anim-sample.js). 79 animaciones comparadas: 0 cm de diferencia. Incluye la física estilo Cascadeur."
        },
        {
          id: "r1-2",
          title: "Tocar un punto lo elige, no lo mueve",
          tag: "Editor",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho: por debajo de 8 píxeles es un toque; ni mueve ni crea clave."
        },
        {
          id: "r1-3",
          title: "Elegir entre puntos amontonados",
          tag: "Editor",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho: volver a tocar pasa al siguiente punto y el nombre sale en grande. Codos y rodillas, activados de serie."
        },
        {
          id: "r1-4",
          title: "No perder cambios",
          tag: "Editor",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho: el segundo dedo o salir de la página guardan lo que llevabas, y los puntos fijados se deshacen."
        },
        {
          id: "r1-5",
          title: "Más muñeco y menos botones",
          tag: "Editor",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho según el boceto que aprobó Daniel: el muñeco ocupa el 78 % en vertical y el 69 % tumbado (antes 35 % y 31 %). Cuatro botones a la izquierda y lo poco usado en «Más»."
        },
        {
          id: "r1-6",
          title: "Ver el ataque quieto y corriendo",
          tag: "Editor",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho: Quieto / Corriendo y un mando de Brazos a Cuerpo. Tronco y brazos iguales que en el juego."
        },
        {
          id: "r1-7",
          title: "Poder animar dash, salto, golpe recibido, muerte y ejecución",
          tag: "Editor",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho: dash, salto, aterrizaje, frenazo, golpe leve y fuerte, muerte y ejecución. Vacío = postura de siempre."
        },
        {
          id: "r1-8",
          title: "Fluidez y prueba en el móvil",
          tag: "Móvil",
          status: "done",
          owner: "Daniel + Agente",
          notes: "Medido con CPU ×4: sin tirones al arrastrar. Daniel, 24 dic: «Se ve igual»."
        }
      ]
    },
    {
      id: "r2-animaciones",
      code: "R2",
      title: "Animaciones con vida",
      subtitle: "Siluetas grandes que se lean a distancia de móvil.",
      status: "in_progress",
      gate: "Daniel juega y dice que pegar, moverse y recibir golpes ya no es soso.",
      metrics: [
        "Golpe recibido, dash y salto con postura propia",
        "Estela de la katana sin esquinas",
        "Sin perder ritmo ni daño por segundo"
      ],
      tasks: [
        {
          id: "r2-1",
          title: "Recibir un golpe se nota",
          tag: "Animación",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho: leve y fuerte, según de dónde venga. No quita control. Falta que Daniel lo vea."
        },
        {
          id: "r2-2",
          title: "Dash con salida y frenada",
          tag: "Animación",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho con el esqueleto nuevo: impulso al salir, frenada al parar. Sale al instante."
        },
        {
          id: "r2-3",
          title: "Salto, aterrizaje y frenazo",
          tag: "Animación",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho con animaciones de Mixamo; en caídas fuertes, rueda."
        },
        {
          id: "r2-4",
          title: "El tronco se retuerce: hombros y cadera por separado",
          tag: "Modelo",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho: 22 huesos de Mixamo. Las animaciones de ataque no cambian."
        },
        {
          id: "r2-5",
          title: "Estela de espada curva",
          tag: "Efectos",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho en juego y editor. Los golpes dan a los mismos enemigos que antes."
        },
        {
          id: "r2-6",
          title: "Ataques exagerados, arma por arma",
          tag: "Armas",
          status: "in_progress",
          owner: "Daniel + Agente",
          notes: "Katana aprobada por Daniel. Las otras siete cuerpo a cuerpo y el yumi, en dev (25 dic). Cargados y golpes en el aire cuerpo a cuerpo, en dev (25 dic). Falta que Daniel las pruebe. Tanegashima, shuriken, ofuda y golpes de pared, sin tocar."
        },
        {
          id: "r2-7",
          title: "Cámara más cerca",
          tag: "Cámara",
          status: "pending",
          owner: "Daniel + Agente",
          notes: "Preparar 2 o 3 distancias para que Daniel elija. El rōnin mide hoy menos de una décima parte de la pantalla."
        },
        {
          id: "r2-8",
          title: "Golpes con niveles: normal, crítico, esquiva perfecta y ejecución",
          tag: "Sensación",
          status: "in_progress",
          owner: "Por asignar",
          notes: "Pausa, temblor, destello y sonido, con los interruptores de Ajustes. Empezado en la antigua F1."
        },
        {
          id: "r2-9",
          title: "Reposo y carrera con más movimiento",
          tag: "Animación",
          status: "done",
          owner: "Claude Code",
          notes: "Hecho, a petición de Daniel antes de R1. Esqueleto y animaciones de Mixamo; saltar obstáculos pequeños con mano izquierda o derecha. Falta que lo pruebe en su Android."
        },
        {
          id: "r2-10",
          title: "Peso al moverse y transiciones propias",
          tag: "Animación",
          status: "in_progress",
          owner: "Claude Code",
          notes: "Fase 1 hecha en dev: giro con inercia y cuerpo que acompaña. Faltan arranque, media vuelta, frenar con el pie que toca y volver del golpe a la carrera."
        }
      ]
    },
    {
      id: "r3-dificultad",
      code: "R3",
      title: "Que cueste ganar",
      subtitle: "Correr no basta y el árbol no regala las primeras oleadas.",
      status: "pending",
      gate: "Daniel juega con su cuenta y dice que ya no es fácil, pero que las muertes son justas.",
      metrics: [
        "Correr en círculos: 20–35 golpes por minuto (hoy 0–14)",
        "Con el árbol al máximo, la vida baja del 70 % en la mitad de las oleadas 5–10",
        "Las cuentas nuevas no lo tienen más difícil"
      ],
      tasks: [
        {
          id: "r3-1",
          title: "Enemigos que alcanzan a quien corre",
          tag: "Enemigos",
          status: "pending",
          owner: "Por asignar",
          notes: "Hoy se paran para pegar y ya no estás. Paso corto hacia tu camino y algunos que te cortan el paso."
        },
        {
          id: "r3-2",
          title: "Tope al poder del árbol al empezar",
          tag: "Equilibrio",
          status: "pending",
          owner: "Daniel + Agente",
          notes: "Hoy empiezas con daño ×2,4. Propuesta: ×1,6 y el resto entre las oleadas 1 y 10. Decide Daniel."
        },
        {
          id: "r3-3",
          title: "Menos vida gratis con el árbol alto",
          tag: "Equilibrio",
          status: "pending",
          owner: "Por asignar",
          notes: "Con el árbol al máximo casi todas las oleadas acaban con la vida llena."
        },
        {
          id: "r3-4",
          title: "Postura en onis grandes",
          tag: "Enemigos",
          status: "pending",
          owner: "Por asignar",
          notes: "Lo que ya tienen los jefes, en versión corta."
        },
        {
          id: "r3-5",
          title: "Ajustar esquiva perfecta y cargas del dash",
          tag: "Combate",
          status: "in_progress",
          owner: "Daniel + Agente",
          notes: "Ya construido. Falta la prueba de Daniel y ajustar tiempos y señal."
        },
        {
          id: "r3-6",
          title: "Hoja de equilibrio al día",
          tag: "Equilibrio",
          status: "pending",
          owner: "Por asignar",
          notes: "Dash, dificultad tardía, cofres, postura, Campaña 2 y el tope nuevo."
        }
      ]
    },
    {
      id: "r4-rendimiento",
      code: "R4",
      title: "Rendimiento móvil",
      subtitle: "Fluido en Android con hordas grandes.",
      status: "pending",
      gate: "45–60 fps en el Android de Daniel en la oleada 15 de las islas.",
      metrics: [
        "≥45 fps con unos 90 enemigos",
        "Sin tirones al morir muchos a la vez"
      ],
      tasks: [
        {
          id: "r4-1",
          title: "Medir en el Android de Daniel",
          tag: "Rendimiento",
          status: "pending",
          owner: "Daniel + Agente",
          notes: "Oleadas 6 y 15, islas y Fragua. Decide qué se optimiza."
        },
        {
          id: "r4-2",
          title: "Simplificar enemigos lejanos y limitar visibles",
          tag: "Rendimiento",
          status: "pending",
          owner: "Por asignar",
          notes: "Usar la horda por GPU que ya existe."
        },
        {
          id: "r4-3",
          title: "Sangre y partículas según presupuesto",
          tag: "Rendimiento",
          status: "pending",
          owner: "Por asignar",
          notes: "Ajustar con los datos de Android."
        },
        {
          id: "r4-4",
          title: "Valorar dividir el juego en módulos",
          tag: "Código",
          status: "pending",
          owner: "Por asignar",
          notes: "Solo si carga más rápido en móvil."
        }
      ]
    },
    {
      id: "r5-despues",
      code: "R5",
      title: "Después",
      subtitle: "No se empieza hasta cerrar R3.",
      status: "pending",
      gate: "R3 cerrada por Daniel.",
      metrics: [
        "Ningún mapa, jefe ni arma nuevos antes de tiempo"
      ],
      tasks: [
        {
          id: "r5-1",
          title: "Botones táctiles: menos y más claros",
          tag: "Móvil",
          status: "pending",
          owner: "Por asignar",
          notes: "Gancho según contexto, cambio de arma, tamaño y posición. Ninguno nuevo."
        },
        {
          id: "r5-2",
          title: "Metas largas: objetivos semanales y costes del árbol",
          tag: "Progresión",
          status: "pending",
          owner: "Por asignar",
          notes: "Incluye en qué gastar los recursos que sobran y separar en la clasificación las salidas en oleada alta."
        },
        {
          id: "r5-3",
          title: "Mesa AR en las gafas",
          tag: "Plataforma",
          status: "in_progress",
          owner: "Daniel + Agente",
          notes: "Construida. Falta probarla en las Quest 3. Detalle en 02-DOCS/wiki/ftd/mesa-ar-quest.md."
        },
        {
          id: "r5-4",
          title: "Flecos de la Campaña 2",
          tag: "Contenido",
          status: "pending",
          owner: "Por asignar",
          notes: "Modelo de Yamata-no-Orochi, monjes de la Fragua, piezas flojas de los mapas y cofres que cambian de sitio al continuar."
        },
        {
          id: "r5-5",
          title: "Contenido nuevo",
          tag: "Contenido",
          status: "pending",
          owner: "Daniel",
          notes: "Se decide con Daniel cuando el juego se sienta bien."
        }
      ]
    },
    {
      id: "base",
      code: "✓",
      title: "Ya construido",
      subtitle: "Giro a survivor, combate, contenido y Campaña 2 (8–15 dic 2026).",
      status: "done",
      gate: "Publicado en main con la v1.9.",
      metrics: [],
      tasks: [
        {
          id: "f0g-1",
          title: "Quitar el Modo Historia de index.html y el clip de guardia del editor",
          tag: "Limpieza",
          status: "done",
          owner: "Claude Code",
          notes: "STORY, Callejón (mapa 2), botones 守/◎ y teclas L/F fuera. engine/story-core.js queda en el repo para reciclar postura/ejecución."
        },
        {
          id: "f0g-2",
          title: "Dash con 2 cargas tras el especial (mismo botón)",
          tag: "Combate",
          status: "done",
          owner: "Claude Code",
          notes: "DASHC (2 cargas, 1,25 s), 3 puntos sobre LANZAR, sacudida si no quedan."
        },
        {
          id: "f0g-3",
          title: "Roadmap, GDD y handoff orientados a survivor",
          tag: "Docs",
          status: "done",
          owner: "Claude Code",
          notes: "Pilares 斬 群 鍛 墨."
        },
        {
          id: "f1-4",
          title: "Avisos 危 en ataques fuertes de onis y jefes",
          tag: "Combate",
          status: "done",
          owner: "Claude Code",
          notes: "PERIL: 危 encima y zona roja que se llena (círculo, cono, línea) en onis aka/ki/midori, Ō-oni y Karura. Commit 241be52."
        },
        {
          id: "f1-5",
          title: "Postura y ejecución 忍殺 en jefes",
          tag: "Combate",
          status: "done",
          owner: "Claude Code",
          notes: "BPO en index.html (sin story-core): golpes, espalda y esquiva perfecta llenan la postura; rota, 3,2 s aturdido y 忍殺 quita 18 %. Onis normales aún no. Commit 617d47d."
        },
        {
          id: "f2-3",
          title: "Jefe nuevo: Ōmukade 大百足 (ciempiés/gusano procedural)",
          tag: "Enemigos",
          status: "done",
          owner: "Antigravity (Gemini)",
          notes: "Implementado en engine/worm-boss.js (SRWorm) e integrado en index.html (oleada 15 + botón en Dojo). 18 segmentos Verlet con límite angular, colisión SRPhysics, 36 patas IK en onda, renderizado InstancedMesh sumi-e, avisos 危 (embestida lineal y látigo circular), postura BPO y ejecución 忍殺 con corte de cola. Verificado con Vitest + Playwright + captura visual."
        },
        {
          id: "f2-5",
          title: "Cofres 箱 con objetos pasivos 道具 y transformaciones",
          tag: "Progresión",
          status: "done",
          owner: "Claude Code",
          notes: "Petición de Daniel (estilo Vampire Survivors). CH, DOGU, DGREC. Commit 3451ed9. Falta ajustar con su prueba."
        },
        {
          id: "f2-6",
          title: "Más dificultad desde la oleada 10",
          tag: "Equilibrio",
          status: "done",
          owner: "Claude Code",
          notes: "Daniel: «muy raro morirse» desde la 10. KG.late/lateK. Commit 8c17c29. Ajustar tras su prueba."
        },
        {
          id: "f2-7",
          title: "Locomoción procedural de enemigos (Foot-IK + SRCrowd)",
          tag: "Animación",
          status: "done",
          owner: "Antigravity (Gemini)",
          notes: "Implementado en src/engine/gpu-crowd.js (6 marchas procedurales GPU, ~135 KB VRAM, 0 CPU extra) y engine/procedural-locomotion.js (SRLoco: IK analítico 2 huesos + Foot Locking sin patinaje + muelles lean/bank/bob/hit-react + brazos reactivos). 41/41 tests Vitest y verificado en Chrome Playwright."
        },
        {
          id: "c2-1",
          title: "Parche de integridad post-v1.8 (Ōmukade, kgPickOni, Bosque B-14 y anti-atascos)",
          tag: "Bugs / Core",
          status: "done",
          owner: "Claude Code",
          notes: "Corregir B-01..B-20 verificados en dev: Ōmukade (+20 魂, desbloqueo Ryū, logro komu 印, Matajefes, armadura/fases e inmunidad a ejecuciones «jefes no»), bloqueo done='1' en kgPickOni (evita salto de oleadas), spawnYokai en suelo en Bosque (arregla 50 % softlock de Onis a 16-20 m en cerezos), mapPull en updateZombies (evita auto-salto de valla 1,1 m), tope de spawns secundarios con waveQueue=0, caída de enemigos en tejados, #fjPick cerrado en openForge y veneno no letal con contrajuego por dash."
        },
        {
          id: "c2-2",
          title: "Rebalanceo de armas, estilos Ryū, Forja, Cofres y desbloqueo híbrido WPU",
          tag: "Equilibrio",
          status: "done",
          owner: "Claude Code",
          notes: "Rescatar Nitō (0.75→0.92) y Tekkō (1.0→1.12), suavizar SHOTSLOW de Tanegashima (0.35→0.52), acotar Ofuda (×7.5→×3.2), arreglar 5 estilos Ryū regresivos (Fūma, Kusari-kama, Oni-no-te, Abe, Niten), Pity Kintsugi en Piedra de los dioses (evita 44,9 % degradación de Letal), acero sin penalización por oleada, curva híbrida CH.need + tope de 2 Henge activos (evita clones 5/5 en Ol. 14), bajar hyotan (0.3→0.18) y peso ×3 + compra de planos en WPU (baja P99 de 6,11 h a 1,68 h)."
        },
        {
          id: "c2-3",
          title: "Reforma de Bendiciones Kago, Santuarios Hokora, Dados y Fusiones",
          tag: "Progresión",
          status: "done",
          owner: "Claude Code",
          notes: "Siempre 2 santuarios en suelo accesible; pulsar 🎲 Dados rota también el Kami oferente; habilitar a Inari desde oleada 1; dar utilidad anti-jefe a Fūjin (+65 % daño a inmunes al empuje), Benzaiten (Discordia: +20 % postura) y Raijin (rebote 1v1); equilibrar curación de fusiones chibana/ketsugetsu/kekkyo."
        },
        {
          id: "c2-4",
          title: "Evolución visual Sumi-e de armas, estelas, Henge y tarjetas de mejora",
          tag: "Visual / UX",
          status: "done",
          owner: "Claude Code",
          notes: "Uniforms uRarity/uAfi en estela trMat (trazo kasure + chispas kintsugi + halo Divino/humo Terrorífico), vetas doradas en mallas WT, adornos 3D ligeros en kgDrawPlayer por cada Henge (cuernos Oni, alas Tengu, colas Zorro, orbes Dragón, sombra Ninja) y chips visuales en cartas #kgo («−1 golpe por zombi» y ruta a Fusión)."
        },
        {
          id: "c2-5",
          title: "Despertar de Armas (真打 Shin'uchi — evoluciones supremas intra-partida)",
          tag: "Contenido",
          status: "done",
          owner: "Claude Code",
          notes: "12 evoluciones aspiracionales en oleadas 12-16 al combinar Arma Legendaria + 2 Martillos Tsuchi / Estilo Ryū, mutando nombre, aspecto y golpe final del combo sin añadir botones."
        },
        {
          id: "c2-6",
          title: "Micro-objetivos vivos dentro de la oleada (Campanas, Sellos y Mensajeros)",
          tag: "Gameplay",
          status: "done",
          owner: "Claude Code",
          notes: "Romper el kiting pasivo sin botones nuevos: Campanas Malditas 鐘 (escolta de campeones → cofre carmesí), Círculos de Purificación 祓 (mantener zona 12 s → Omiki en vivo) y Kitsune/Tanuki de tejados (premia gancho y parkour)."
        },
        {
          id: "c2-7",
          title: "Bioma 3: Puerto Fantasma de Dan-no-ura + Jefe Umibōzu",
          tag: "Mapas / Jefes",
          status: "done",
          owner: "Claude Code",
          notes: "Muelles, barcos encallados y mástiles con gancho; Marea Carmesí cada 5 oleadas que electrifica/ralentiza cota 0; cangrejos Heikegani y coloso marino con postura en tentáculos/manos."
        },
        {
          id: "c2-8",
          title: "Bioma 4: Fragua Volcánica del Monte Hiei + Jefe Shuten-dōji",
          tag: "Mapas / Jefes",
          status: "done",
          owner: "Claude Code",
          notes: "Canales de escoria incandescente (empujar enemigos dentro los incinera), menas volcánicas explosivas de doble acero y rey Oni de 2 fases."
        },
        {
          id: "c2-9",
          title: "Bioma 5 Final: Eclipse del Santuario Roto + Hidra Yamata-no-Orochi",
          tag: "Endgame",
          status: "done",
          owner: "Claude Code",
          notes: "Clima cambiante cada 5 oleadas gobernado por un Kami corrupto y jefe final multicabeza en oleada 25 reutilizando y ampliando engine/worm-boss.js."
        },
        {
          id: "c2-10",
          title: "Contratos de Calamidad 災 (1-10), Altar Kintsugi post-Árbol y Ranking separado",
          tag: "Meta / Economía",
          status: "done",
          owner: "Claude Code",
          notes: "Sustituir inflación plana por contratos modulares con sellos por arma, abrir sumidero infinito para los +72 印 y excedentes de 🪙/角/霊/桜 (templado maestro, cosméticos de tinta y amuleto Omamori de Kami inicial) y separar en el ranking Camino Puro (Ol. 1) de Salidas 道."
        },
        {
          id: "f2-2",
          title: "Mapas nuevos: Puerto, Fragua y Eclipse",
          tag: "Mapas",
          status: "done",
          owner: "Por asignar",
          notes: "Cubierto por c2-7, c2-8 y c2-9."
        }
      ]
    }
  ],

  agentLog: [
    {
      date: "2027-01-01 22:45",
      agent: "Claude Code",
      phase: "Los 10 errores de Sentry",
      done: "Seis venían de que githack mezcla archivos de versiones distintas: ahora cada archivo lleva la huella de su contenido, las páginas la comprueban al arrancar y, si no casan, el juego salta solo a la última versión completa. En la Mesa AR, salir y escanear ya no cortan el bucle, y un mando que no vibra no da error. Sin gráficos 3D sale un aviso en vez de la pantalla negra. Sentry recibe la versión del juego. Pruebas nuevas: sello.test.js, verify-versiones.mjs y verify-xr-cierre.mjs. 757 unitarias y las 56 de navegador en verde (6 necesitaron repetirse; verify-xr dependía de la suerte y se corrigió).",
      notDone: "Sin probar en las gafas de verdad ni en un móvil. Sin revisión por otro agente.",
      next: "Publicado en main como v1.15 con el sí de Daniel y los 10 marcados como resueltos en Sentry. Falta que pruebe en las gafas «Volver a escanear la habitación»."
    },
    {
      date: "2026-12-31 06:30",
      agent: "Claude Code",
      phase: "Saltar sin frenar, sombra entera y tinta de noche",
      done: "El rōnin ve venir los obstáculos y los pasa a la velocidad que llevaba (antes se quedaba a 0 m/s). Por la pared corre agachado. Su cuerpo hace sombra y de noche se ven las manchas, el trazo y el papel. Comprobaciones nuevas en verify-vault, verify-paredes y verify-sombras.",
      notDone: "Sin probar en Android. Sin revisión por otro agente.",
      next: "Publicado en main como v1.14. Que Daniel diga cómo lo ve en su móvil."
    },
    {
      date: "2026-12-31 06:00",
      agent: "Claude Code",
      phase: "Sombrero de paja y tinta de verdad",
      done: "El rōnin lleva un sombrero de paja grande que cede ante los brazos y choca con la bufanda. Hombros con músculo. Las sombras tienen borde mojado y la línea engorda, adelgaza y no pisa las manos. Pruebas nuevas kasa.test.js y verify-sombrero.mjs.",
      notDone: "Sin probar en Android ni en gafas de verdad. Sin revisión por otro agente.",
      next: "Que Daniel lo vea en su móvil y diga si prefiere jugar con sombrero o sin él."
    },
    {
      date: "2026-12-31 02:00",
      agent: "Claude Code",
      phase: "El enlace del juego invita a entrar",
      done: "Al compartir el enlace sale una imagen del juego con su título y una frase; la pestaña y el móvil muestran el icono. Prueba nueva enlace.test.js.",
      notDone: "Sin ver la tarjeta en WhatsApp ni Instagram. Sin revisión por otro agente. No está en main.",
      next: "Permiso de Daniel para main: la tarjeta solo se lee de la web oficial."
    },
    {
      date: "2026-12-31 01:00",
      agent: "Claude Code",
      phase: "La bufanda ya no atraviesa al rōnin",
      done: "La cinta roja choca con el cuerpo de verdad (tronco, cabeza, melena, brazos y piernas) y nace de un pañuelo al cuello. Vale también en la pared, montado y de oni gigante. Prueba nueva verify-bufanda.mjs, que mide la malla.",
      notDone: "Sin probar en un Android ni en gafas. Sin revisión por otro agente. No está en main.",
      next: "Que Daniel la vea en su móvil y diga si pasa a main."
    },
    {
      date: "2026-12-30 20:15",
      agent: "Claude Code",
      phase: "Puño de piedra, el cargado nuevo del Tekkō Kudaki",
      done: "Al mantener, las rocas del suelo suben y forman un puño enorme en la mano; al soltar sale volando unos 9 m, se lleva a los que pilla y revienta, o antes contra una pared o un jefe. Toma el color de la bendición, se ve igual en el editor y lo ve el compañero. «Tierra partida» lo manda más lejos y rompe el suelo a su paso. Daño parecido al de antes.",
      notDone: "Sin probar en un Android, en gafas ni en una sala con dos móviles. Sin revisión por otro agente.",
      next: "Que Daniel pruebe el puño de piedra en el dojo y diga si llega lo bastante lejos."
    },
    {
      date: "2026-12-30 19:15",
      agent: "Claude Code",
      phase: "Arrastre, el especial nuevo del Tekkō Kudaki",
      done: "El agarre del Kudaki pasa a ser un arrastre: coge a un zombi por la nuca, corre 0,8 s llevándose a los que cruza, salta con él dando una vuelta y cae de cabeza sobre todos. Se guía con el joystick y el especial otra vez adelanta el salto. Dos animaciones editables, un surco de tinta nuevo y el martillo «Segundo temblor». El agarre del Tekkō no cambia.",
      notDone: "Sin probar en un Android, en gafas ni en una sala con dos móviles. Sin medir el daño por segundo del especial. Sin revisión por otro agente.",
      next: "Que Daniel pruebe el arrastre en el dojo y diga si la carrera se queda corta o larga."
    },
    {
      date: "2026-12-30 18:15",
      agent: "Claude Code",
      phase: "Tekkō Kudaki (arma de prueba)",
      done: "Puños que rompen, inspirados en las luchadoras de Lost Ark: 5 golpes que van a más, cargado que rompe el suelo en línea, caída con el puño por delante y agarre con estallido. Nueve animaciones escritas a mano, iguales en juego, editor y carpeta. Efectos nuevos de tinta: roca que salta y suelo agrietado. Contra un enemigo pega como el Tekkō; contra grupos, más.",
      notDone: "Sin probar en un Android, en gafas ni en una sala con dos móviles. Sin estilo propio. Sin revisión por otro agente.",
      next: "Que Daniel pruebe el Tekkō Kudaki en el dojo (Elegir arma, la última) y diga qué golpe cambiaría."
    },
    {
      date: "2026-12-29 19:30",
      agent: "Claude Code",
      phase: "Katana Ryūsui (arma de prueba)",
      done: "Una copia de la katana con los golpes de un vídeo de Instagram que mandó Daniel: 7 tajos al tocar, 4 en el aire al soltar la carga y el picado. Posturas escritas a mano mirando los fotogramas, 12 animaciones iguales en juego, editor y carpeta. El editor deja que un golpe vuelva a dar a los mismos enemigos. Daño por segundo igualado al de la katana.",
      notDone: "Sin probar en un Android, en gafas ni en una sala con amigos. Sin estilo propio. Los efectos de agua del vídeo no se copiaron: usa la tinta del juego.",
      next: "Que Daniel pruebe la Katana Ryūsui en el dojo (Elegir arma, la última) y diga si el combo se parece al vídeo y qué golpe cambiaría."
    },
    {
      date: "2026-12-29 18:38",
      agent: "Claude Code",
      phase: "v1.12 publicada en main",
      done: "En la web oficial los enemigos llevan los ojos rojos, también para quien ya jugaba (una vez; si los apaga, se respeta). Coste en móvil simulado con 60 enemigos: 0,3 ms por imagen como mucho.",
      notDone: "Sin probar en un Android, en gafas ni entre dos móviles. Los números de daño siguen apagados de serie en la web oficial.",
      next: "Que Daniel abra la web oficial en su Android y diga si va fluida y si ve bien a los enemigos de noche."
    },
    {
      date: "2026-12-29 16:06",
      agent: "Claude Code",
      phase: "v1.11 publicada en main",
      done: "En la web oficial vienen encendidos el protagonista 3D y la noche de niebla, también para quien ya jugaba. El online ya estaba entero en la v1.10. Coste medido en móvil simulado con 60 enemigos: de 1 a 5 ms más por imagen. Tres pruebas que fallaban a ratos (asedio, peso, islas) quedan corregidas: eran defectos de la prueba.",
      notDone: "Sin probar en un Android, en gafas ni entre dos móviles. Los ojos rojos y los números de daño siguen apagados de serie en la web oficial.",
      next: "Que Daniel abra la web oficial en su Android y diga si va fluida y si ve bien a los enemigos de noche."
    },
    {
      date: "2026-12-29 15:03",
      agent: "Claude Code",
      phase: "v1.10 publicada en main",
      done: "main pasa de la v1.9 a la v1.10 con el sí de Daniel. Antes: 718 pruebas unitarias, las 50 del juego y la web oficial simulada en móvil con los cinco mapas, sin errores.",
      notDone: "Sin probar en un Android ni en gafas de verdad. En la web oficial, el protagonista 3D y la noche de niebla siguen apagados de serie.",
      next: "Que Daniel abra la web oficial en su Android y diga si algo va mal."
    },
    {
      date: "2026-12-29 14:30",
      agent: "Claude Code",
      phase: "Islas de los cerezos: molinos, huertos y atardecer",
      done: "Dos molinos con la rueda en el arroyo. Ocho bancales nuevos con cinco plantas que se rompen con hojas y sonido propio, contador y cofre de oro al acabar. Se guarda, se comparte en el Asedio entre amigos y se replanta en el dojo. Luz de atardecer en suelo, agua, nubes, cielo y niebla. Los cofres del dojo ya se abren.",
      notDone: "Sin probar en móvil ni en gafas de verdad, ni los huertos entre dos móviles. Nada en main.",
      next: "Que Daniel lo juegue y diga qué retocar."
    },
    {
      date: "2026-12-29 01:30",
      agent: "Claude Code",
      phase: "Salas: Jugar cerca",
      done: "Botón en la sala que abre un canal directo dentro de la misma wifi, con permiso de micrófono solo para quien lo toca y sin grabar. Vuelta sola a internet si se separan. Ayuda del multijugador y prueba nueva.",
      notDone: "Sin probar con dos móviles y zona wifi. Nada en main.",
      next: "Que Daniel y su amigo lo prueben y digan los milisegundos.",
      files: ["index.html", "src/engine/net-link.js", "tests/e2e/verify-cerca.mjs", "tests/e2e/sala-kit.mjs"]
    },
    {
      date: "2026-12-28 23:30",
      agent: "Claude Code",
      phase: "Salas: Asedio entre amigos con mala red",
      done: "Fotos de los enemigos con la hora del anfitrión y reproducidas a su ritmo; golpes del invitado con reacción inmediata y sin saltos en el anfitrión; transformaciones, fusión y arma mejorada del compañero a la vista. Prueba nueva con retraso, tirones y pérdidas, que el código anterior suspende.",
      notDone: "Sin repetir con dos móviles de verdad. Nada en main.",
      next: "Que Daniel y su amigo repitan el Asedio con Daniel de invitado.",
      files: ["index.html", "src/engine/sala.js", "tests/e2e/verify-red-mala.mjs", "tests/e2e/verify-companero.mjs", "tests/e2e/sala-kit.mjs", "tests/unit/sala.test.js"]
    },
    {
      date: "2026-12-28 18:30",
      agent: "Claude Code",
      phase: "Salas: ver lo que hace el compañero",
      done: "Ataques, estelas, disparos, zonas, poderes y sonidos del compañero en los demás móviles; sus bajas mueren a la vista; modelo del rōnin para el compañero; movimiento con reloj parejo. Relevo con mensajes confirmados y repetidos, y Mosquitto como reserva en vez de EMQX.",
      notDone: "Sin probar con dos móviles de verdad. Nada en main.",
      next: "Que Daniel y su amigo lo prueben con la misma versión.",
      files: ["index.html", "src/engine/sala.js", "src/engine/net-link.js", "tests/e2e/verify-companero.mjs", "tests/unit/sala.test.js", "tests/unit/net-link.test.js"]
    },
    {
      date: "2026-12-28 17:00",
      agent: "Claude Code",
      phase: "Salto y pisadas a petición de Daniel",
      done: "Salto nuevo de tela y pie. Pisadas a la mitad de volumen, con 10 tomas de piedra y 10 de madera, tono distinto en cada pie. Pasos de agua en los arroyos de las islas de los cerezos.",
      notDone: "Las pisadas de onis y jefes no cambian. Ninguna persona los ha oído. Nada en main.",
      next: "Que Daniel los oiga y diga si el volumen está bien.",
      files: ["tools/audio/receta.txt", "src/engine/sfx.js", "index.html", "tests/e2e/verify-voces.mjs"]
    },
    {
      date: "2026-12-28 15:30",
      agent: "Claude Code",
      phase: "Salas online a petición de Daniel",
      done: "Asedio entre amigos: de 2 a 4 móviles en la misma partida, en los cinco mapas y con aliados en los huecos. Probado con tres móviles simulados hasta la oleada 3, también por el relevo público: mismas bajas en los tres y sin errores. Un camino por jugador para los enemigos (5,2 a 0,6 ms por paso).",
      notDone: "Sin probar con dos móviles de verdad. Sin arañas, Ōmukade ni montar a Karura con amigos. Nada en main.",
      next: "Que Daniel lo pruebe con otro móvil (T8 de la ficha).",
      files: ["index.html", "src/engine/sala.js", "src/engine/physics.js", "tests/e2e/sala-kit.mjs", "tests/e2e/verify-asedio-amigos.mjs", "tests/e2e/verify-asedio-partida.mjs", "02-DOCS/wiki/ftd/salas-online.md"]
    },
    {
      date: "2026-12-28 15:00",
      agent: "Claude Code",
      phase: "Sonidos a petición de Daniel (tercera vuelta)",
      done: "157 sonidos rehechos con grabaciones CC0 casi sin tocar: voces, pisadas, golpes, avisos, premios y menús. Elegidos escuchando unas 700 pruebas con dos modelos de IA instalados en el PC. De 53 que no se parecían a lo suyo quedan 10.",
      notDone: "Los cortes de espada y los efectos visuales no se han tocado. Sin probar en móvil ni gafas; ninguna persona los ha oído. Nada en main.",
      next: "Que Daniel oiga las voces en el dojo y diga cuáles no le gustan.",
      files: ["audio/sfx/", "tools/audio/receta.txt", "tools/audio/oido.py", "src/engine/sfx.js", "02-DOCS/wiki/ftd/sonidos-y-vfx.md"]
    },
    {
      date: "2026-12-28 13:30",
      agent: "Claude Code",
      phase: "Salas online a petición de Daniel",
      done: "Las salas conectan con datos móviles por un relevo cifrado y vuelven solas tras un corte. 1 contra 1 y todos contra todos en los cinco mapas. Asedio con mapa, 4 dificultades y 1-4 jugadores. Milisegundos y camino de cada uno en la sala. Arreglado el fallo que dejaba de dibujar en las partidas entre jugadores.",
      notDone: "El Asedio entre amigos: los compañeros son la máquina. Sin probar con dos móviles de verdad. Nada en main.",
      next: "Asedio entre amigos (T7 de la ficha) y que Daniel pruebe una sala entre dos móviles.",
      files: ["index.html", "src/engine/net-link.js", "src/engine/sala.js", "tests/e2e/verify-salas.mjs", "tests/e2e/verify-asedio.mjs", "02-DOCS/wiki/ftd/salas-online.md"]
    },
    {
      date: "2026-12-28 02:00",
      agent: "Claude Code",
      phase: "R2 · Que se sienta bien: sonido y efectos",
      done: "157 sonidos nuevos con grabaciones CC0: voces de cada bicho al aparecer, atacar y morir, y pisadas según el suelo. La voz de cada bicho se baja la primera vez que sale. Tajo, impacto y sangre rehechos; arreglado un fallo que llenaba el suelo de hojas rojas.",
      notDone: "Sin probar en móvil ni gafas, y sin medir fps. Nadie ha oído los sonidos. Nada en main.",
      next: "Que Daniel juegue en dev y diga qué voces cambiar y si los efectos van por buen camino.",
      files: ["index.html", "src/engine/sfx.js", "src/engine/ink-vfx.js", "src/engine/sumie-post.js", "audio/sfx/", "tools/audio/juego.py", "tests/e2e/verify-voces.mjs", "02-DOCS/wiki/ftd/sonidos-y-vfx.md", "02-DOCS/wiki/ftd/vfx-tinta.md"]
    },
    {
      date: "2026-12-27 23:59",
      agent: "Claude Code",
      phase: "R4 · Rendimiento y ambientación de prueba",
      done: "Las sombras del sol se rehacen una imagen sí y otra no y se ven igual en los cinco mapas. Niebla de día en las Islas de los cerezos: clara, apoyada en cada isla, rebosando por los bordes y sin tapar el vacío ni el color de los golpes. También en la Mesa AR.",
      notDone: "Sin probar en un móvil ni en gafas de verdad. En las islas la niebla cuesta unos 4 ms por imagen en un móvil simulado. Nada en main.",
      next: "Que Daniel vea las islas con niebla y diga si la quiere más suave o más densa, y si nota algo raro en las sombras en su Android.",
      files: ["index.html", "src/engine/mist.js", "src/engine/sumie-post.js", "tests/e2e/verify-sombras.mjs", "tests/e2e/verify-niebla.mjs", "02-DOCS/wiki/ftd/sombras-alternas.md", "02-DOCS/wiki/ftd/noche-de-niebla.md"]
    },
    {
      date: "2026-12-27 23:59",
      agent: "Claude Code",
      phase: "Mapa nuevo a petición de Daniel",
      done: "Islas de los cerezos (mapa 1): trazado con vacío real, terreno, casas, pagoda y árboles de Blender, puentes y barco de sculta. Los enemigos cruzan puentes y suben a los balcones sin caerse. Tronco de hebras y copa de ramilletes pintados. Textos, dojo, Info y Mesa AR al día. En móvil simulado, el doble de fps que la ciudad.",
      notDone: "Sin probar en un móvil ni en gafas de verdad. El bosque de sakura y el editor de mapas en Blender quedan retirados. Nada en main.",
      next: "Que Daniel lo juegue (dojo → «Ir a las islas») y diga qué retocar y si caer se siente justo.",
      files: ["index.html", "src/engine/cerezos.js", "src/engine/sumie-post.js", "src/engine/xr-table.js", "models/cerezos/", "models/src/cerezos/", "tests/unit/cerezos.test.js", "tests/e2e/verify-cerezos.mjs", "02-DOCS/wiki/ftd/mapa-islas-cerezos.md"]
    },
    {
      date: "2026-12-27 23:45",
      agent: "Claude Code",
      phase: "Sonidos más agradables · mezcla",
      done: "Motor de sonido con tope de voces, prioridades y bajada breve de los golpes cuando pasa algo importante. 89 usos de dos sonidos repartidos en ocho por significado. El cofre usa la misma mezcla. Skill sound-effects y herramientas en tools/audio.",
      notDone: "Las grabaciones son las de antes. Sin probar en Android. Nada en main.",
      next: "Que Daniel elija estilo en la página de escucha. Después, rehacer todos los sonidos.",
      files: ["src/engine/sfx.js", "index.html", "tests/unit/sfx.test.js", "tools/audio/"]
    },
    {
      date: "2026-12-27 23:30",
      agent: "Claude Code",
      phase: "R2 · Peso al moverse, fase 1",
      done: "Módulo SRMOTOR: giro con muelle y límite de aceleración, pecho y cabeza que se adelantan, inclinación con muelle y pie agarrado en curva. Con ?peso=0 el juego sale idéntico al de antes, fotograma a fotograma. Prueba nueva: verify-peso.mjs, con las 12 armas.",
      notDone: "Sin probar en Android ni en la Mesa AR. Faltan las fases 2, 3 y 4. Nada en main.",
      next: "Que Daniel compare con y sin ?peso=0. Después, arranque y media vuelta con animación propia."
    },
    {
      date: "2026-12-27 21:00",
      agent: "Claude Code",
      phase: "R2 · Efectos en la Mesa AR",
      done: "Causa: la cámara de las gafas lleva la escala de la mesa y los dibujos la heredaban. Arreglado, con prueba que mira los píxeles en unas Quest 3 simuladas. Noche de niebla y ojos rojos dentro de la mesa, pintados en los materiales. Armas del suelo en una malla y partículas que solo mandan lo que se ve.",
      notDone: "Sin probar en gafas de verdad: el MCP de Meta no las encontró. Nada en main.",
      next: "Que Daniel lo pruebe en las Quest con ?ardebug=1 y diga fps, oscuridad de la noche y si los efectos tapan.",
      files: ["index.html", "src/engine/ink-vfx.js", "src/engine/armas.js", "src/engine/mist.js", "src/engine/xr-table.js", "tests/e2e/xr-page.mjs", "tests/e2e/verify-xr-efectos.mjs"]
    },
    {
      date: "2026-12-27 19:31",
      agent: "Claude Code",
      phase: "R4 · Rendimiento (adelanto) y noche de niebla",
      done: "Medido con perfilador qué frenaba la lógica: zombis con campos añadidos sobre la marcha, caminos que se recalculaban y cajas lejanas en los muñecos. Un 11-47 % menos por paso según el mapa y partidas idénticas (60 de 60). La niebla se apoya en el terreno y no sube a tejados ni copas.",
      notDone: "Sin probar en un Android de verdad. Sin tocar el dibujo ni las sombras. Nada en main.",
      next: "Que Daniel juegue en su Android a la oleada 6 y a la 15 y diga si va más fluido, y si le gusta que la niebla se quede abajo. Después, aligerar el dibujo: sombras una imagen sí y otra no.",
      files: ["index.html", "src/engine/physics.js", "src/engine/mist.js", "tests/unit/zombi-campos.test.js", "tests/unit/physics.test.js", "tests/unit/mist.test.js", "tests/e2e/verify-niebla.mjs"]
    },
    {
      date: "2026-12-27 18:27",
      agent: "Claude Code",
      phase: "Silueta de las armas del suelo",
      done: "Cada arma del suelo es su silueta plana, del color de la rareza y siempre de cara a la cámara, en vez de un palito; la común, en gris tinta. Los filtros de tinta y de noche ya no apagan ese color. 644 pruebas rápidas y 40 pasadas del navegador, sin fallos. Con siete en el suelo cuestan 1-2 fps en móvil simulado.",
      notDone: "Las piedras, los emblemas y los orbes del suelo siguen igual. Sin probar en Android ni en gafas de verdad. main sin tocar.",
      next: "Que Daniel pruebe la noche de niebla en el móvil y diga si la quiere fija, solo para algunos mapas o fuera, y si va fluida. Sigue pendiente: que vea los modelos y los efectos nuevos de cada arma y diga cuál retocar, que pruebe la ofuda (si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos) y el joystick en el iPhone que fallaba. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).",
      files: ["src/engine/armas.js", "src/engine/siluetas.js", "tools/armas/siluetas.mjs", "index.html", "tests/unit/armas.test.js", "tests/e2e/verify-laminas.mjs"]
    },
    {
      date: "2026-12-27 18:10",
      agent: "Claude Code",
      phase: "Noche de niebla (ambientación para probar)",
      done: "Niebla con volumen en los cinco mapas, brillo en efectos, faroles y lava, y ojos rojos en zombis, monstruos y jefes. Dos interruptores y dos deslizadores en Ajustes → Gráficos. Al apagarla, la imagen es la de antes. En un móvil medio simulado cuesta unos 3-8 ms por imagen; lo que más frena el juego, con noche o sin ella, es la lógica.",
      notDone: "Sin probar en un Android de verdad, iPhone ni gafas. El editor no la enseña. Nada en main.",
      next: "Que Daniel pruebe la noche de niebla en el móvil y diga si la quiere fija, solo para algunos mapas o fuera, y si va fluida. Sigue pendiente: que vea los modelos y los efectos nuevos de cada arma y diga cuál retocar, que pruebe la ofuda (si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos) y el joystick en el iPhone que fallaba. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).",
      files: ["src/engine/mist.js", "src/engine/gpu-crowd.js", "src/engine/worm-boss.js", "index.html", "tests/unit/mist.test.js", "tests/e2e/verify-niebla.mjs"]
    },
    {
      date: "2026-12-27 17:28",
      agent: "Claude Code",
      phase: "Modelos nuevos de todas las armas",
      done: "Once armas con modelo nuevo en un solo archivo que usan el juego y el editor, lo que se lanza con su forma e iconos de forja y armería a juego. 622 pruebas rápidas y 39 pasadas del navegador, sin fallos; misma fluidez.",
      notDone: "El arma del suelo sigue siendo un palito de color. Sin probar en Android ni en gafas de verdad. main sin tocar.",
      next: "Que Daniel vea en el móvil los modelos y los efectos nuevos de cada arma y diga cuál retocar (la katana y el kanabō siguen su lámina; las demás, la misma idea). Y que pruebe la ofuda: si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos. Falta que se pruebe el joystick en el iPhone que fallaba. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).",
      files: ["src/engine/armas.js", "src/engine/kanabo.js", "index.html", "editor.html", "tests/unit/armas.test.js"]
    },
    {
      date: "2026-12-27 16:26",
      agent: "Claude Code",
      phase: "Kanabō nuevo del Ō-oni",
      done: "Modelo nuevo con el estilo del kanabō del rōnin: más gordo, seis filas de pinchos, mango rojo trenzado y contorno de tinta. Mide lo mismo.",
      notDone: "Sin probar en un móvil de verdad ni en gafas. Los golpes del jefe no cambian. Nada en main.",
      next: "Que Daniel vea el kanabō nuevo y las láminas de cada arma en el móvil y diga cuál retocar (la katana y el kanabō siguen su lámina; las demás, la misma idea). Y que pruebe la ofuda: si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos. Falta que se pruebe el joystick en el iPhone que fallaba. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).",
      files: ["models/src/kanabo/kanabo_gen.py", "models/kanabo.glb", "models/zmodel.js", "tests/unit/kanabo-ooni.test.js"]
    },
    {
      date: "2026-12-27 15:58",
      agent: "Claude Code",
      phase: "Efectos de cada arma como en las láminas",
      done: "Arcos abiertos con el filo casi blanco en vez de anillos. Mazazo con grietas de luz. Rara, épica, legendaria, Divina y Terrorífica añaden cada una lo suyo. Cada arma se reconoce por su dibujo. Modelo nuevo del kanabō. Arreglada la estela a trozos de nitō y kama.",
      notDone: "Sin probar en un móvil de verdad, en gafas ni en una sala con otra persona. El kanabō del Ō-oni no se ha tocado. Nada en main.",
      next: "Que Daniel vea el kanabō nuevo y las láminas de cada arma en el móvil y diga cuál retocar (la katana y el kanabō siguen su lámina; las demás, la misma idea). Y que pruebe la ofuda: si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos. Falta que se pruebe el joystick en el iPhone que fallaba. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).",
      files: ["src/engine/ink-vfx.js", "src/engine/kanabo.js", "tools/vfx/tinta.py", "index.html", "editor.html", "tests/e2e/verify-laminas.mjs"]
    },
    {
      date: "2026-12-27 14:10",
      agent: "Claude Code",
      phase: "Zombis atascados en las esquinas",
      done: "Un zombi corpulento que quedaba parado rozando una esquina de frente la empujaba para siempre. Ahora sale por el lado que asoma. De 14 esquinas con atasco en la ciudad, el bosque y el eclipse, más el farol del puerto, a 0. La prueba del puerto ya no falla a ratos.",
      notDone: "Sin probar en un móvil de verdad. Nada en main.",
      next: "Que Daniel pruebe la ofuda en el móvil: si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos. Y que vea las nueve monturas y diga cuáles retocar (el jabalí y la carpa ya los aprobó). Falta que se pruebe el joystick en el iPhone que fallaba. Con sus láminas: katana y demás armas. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).",
      files: ["index.html", "tests/e2e/verify-puerto.mjs"]
    },
    {
      date: "2026-12-27 13:15",
      agent: "Claude Code",
      phase: "La bandada de la ofuda",
      done: "Idea de Daniel: los talismanes giran a tu alrededor, el básico los lanza y el que acierta vuelve. La rareza da 3, 4, 5 o 6, más seguimiento y más básicos montado. En común casi hay que apuntar. Medido: Legendaria Letal de 230 a 176 contra uno y de 1005 a 629 en grupo. Forja, ayuda, códice y hoja de equilibrio al día.",
      notDone: "Sin probar en Android, gafas de verdad ni sala con otra persona. Nada en main.",
      next: "Que Daniel pruebe la ofuda en el móvil: si se entiende que los talismanes vuelven, si la común se siente torpe y si montado bastan 3, 4, 5 y 6 básicos. Y que vea las nueve monturas y diga cuáles retocar (el jabalí y la carpa ya los aprobó). Falta que se pruebe el joystick en el iPhone que fallaba. Con sus láminas: katana y demás armas. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).",
      files: ["index.html", "tests/e2e/verify-bandada.mjs", "02-DOCS/wiki/ftd/ofuda-equilibrio.md"]
    },
    {
      date: "2026-12-27 12:20",
      agent: "Claude Code",
      phase: "Límite de la montura",
      done: "A petición de Daniel: al tercer básico te bajas y la montura sale lanzada contra el enemigo más cercano. La Legendaria dura 8 s, antes sin límite. Al bajar, 3 s de descanso por cada 8 volados, para que no se vuelva a montar en el acto. Ayuda del arma y hoja de equilibrio al día.",
      notDone: "Sin probar en Android, en un iPhone de verdad ni en una sala con otra persona. verify-xr sin pasar (falta iwer). main no se toca: Daniel dijo «solo dev».",
      next: "Que Daniel pruebe la montura en el móvil: se acaba al tercer básico o a los 8 s en Legendaria. Y que vea las nueve y diga cuáles retocar (el jabalí y la carpa ya los aprobó). Falta que se pruebe el joystick en el iPhone que fallaba. El básico de la ofuda está estudiado y aparcado en ftd/ofuda-equilibrio.md: no tocarlo sin su sí. Con sus láminas: katana y demás armas. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8. No publicar en main: Daniel dijo «solo dev» (27 dic).",
      files: ["index.html", "tests/e2e/verify-dedos.mjs", "tests/e2e/verify-monturas.mjs", "02-DOCS/wiki/ftd/joystick-y-grulla.md"]
    },
    {
      date: "2026-12-27 01:40",
      agent: "Claude Code",
      phase: "Monturas de papel",
      done: "El especial de la ofuda monta un animal de papel según el dios del especial: dragón, corcel, león, ciervo, jabalí, conejo, carpa y zorro; sin dios, una grulla nueva. El rōnin va sentado y dispara girando el tronco. Aura, papeles y explosión del color del dios. Se ve en las salas. Guardado el estudio de equilibrio de la ofuda con su medidor.",
      notDone: "Sin probar en Android, en gafas de verdad ni en una sala con otra persona. El básico de la ofuda no se ha tocado: aparcado.",
      next: "Que Daniel vea en el móvil las nueve monturas y diga cuáles retocar (el jabalí y la carpa ya los aprobó). El básico de la ofuda está estudiado y aparcado en ftd/ofuda-equilibrio.md: no tocarlo sin su sí. Con sus láminas: katana y demás armas. Falta que se pruebe el joystick en el iPhone que fallaba, decidir si la montura Legendaria lleva tope, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: ["index.html", "src/engine/mounts.js", "engine/mounts.js", "tests/unit/mounts.test.js", "tests/e2e/verify-monturas.mjs", "tools/equilibrio/basicos.mjs", "02-DOCS/wiki/ftd/monturas-papel.md", "02-DOCS/wiki/ftd/ofuda-equilibrio.md"]
    },
    {
      date: "2026-12-27 00:26",
      agent: "Claude Code",
      phase: "Fallos de jugadores",
      done: "El joystick, la cámara y los botones se sueltan solos si el navegador pierde el dedo (iPhone), y siempre al pausar o salir de la página. La cruceta del mando ya no se queda pulsada tras un menú. La grulla no se alarga por abrir el menú a medio vuelo.",
      notDone: "Sin probar en un iPhone de verdad. verify-xr sin pasar (falta iwer). La grulla Legendaria sigue sin límite: decide Daniel.",
      next: "Que se pruebe en el iPhone que fallaba, con el enlace de dev. Daniel decide si la grulla Legendaria lleva tope. Después, lo de antes: talismanes en el móvil, láminas de las monturas, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: ["index.html", "tests/e2e/verify-dedos.mjs", "02-DOCS/wiki/ftd/joystick-y-grulla.md"]
    },
    {
      date: "2026-12-27 00:30",
      agent: "Claude Code",
      phase: "R2 · efectos de tinta",
      done: "Talismanes de papel de la ofuda según las láminas de Daniel: forma por dios, borde por rareza, estela del color de la bendición. También los pegados, el de aparecer en el suelo y los de otros jugadores. Ayuda del juego al día.",
      notDone: "Sin probar en Android, gafas ni en una sala con otra persona. La grulla del especial sigue igual.",
      next: "Que Daniel vea en el móvil los talismanes de cada dios y mande las láminas de las monturas; la primera, el dragón de Raijin. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: ["src/engine/paper.js", "index.html", "tests/e2e/verify-talismanes.mjs", "tests/unit/paper.test.js"]
    },
    {
      date: "2026-12-26 15:00",
      agent: "Claude Code",
      phase: "R2 · efectos de tinta",
      done: "Destellos del arma según rareza y afilado. Estela legendaria con luz y color de la bendición. Efectos propios para la legendaria Divina (Amanecer) y la Terrorífica (Hambre). Ayuda de la forja al día.",
      notDone: "Sin probar en Android, gafas ni multijugador. El editor no enseña destellos.",
      next: "Que Daniel vea en el móvil los destellos de cada rareza y las dos legendarias especiales, y diga si quiere más o menos. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: ["src/engine/ink-vfx.js", "index.html", "tests/e2e/verify-destellos.mjs", "tests/unit/ink-vfx.test.js"]
    },
    {
      date: "2026-12-26 12:00",
      agent: "Claude Code",
      phase: "R2 · efectos de tinta",
      done: "Efectos transparentes para ver la pelea y color propio de cada bendición en ataque, cargado, especial, dash y esquiva perfecta. Arreglado el filtro de papel, que los dejaba grises. Las ondas de los jefes son siempre rojas. Ayuda del juego al día.",
      notDone: "Sin probar en Android, gafas ni multijugador.",
      next: "Que Daniel vea en el móvil los efectos transparentes y con el color de cada bendición, y diga si los quiere más suaves o más vivos. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: ["src/engine/ink-vfx.js", "src/engine/sumie-post.js", "index.html", "tests/e2e/verify-tinta.mjs"]
    },
    {
      date: "2026-12-25 22:14",
      agent: "Claude Code",
      phase: "R2 · efectos de tinta",
      done: "Borrado Effekseer del repositorio, con el sí de Daniel: motor, nueve efectos, conversor, prueba y su enganche en el postprocesado. El juego ya no lo usaba.",
      notDone: "Sin probar en Android, gafas ni multijugador.",
      next: "Que Daniel vea en el móvil los efectos y los golpes nuevos, y diga cuáles quiere más fuertes o más suaves. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: ["src/engine/sumie-post.js", "scripts/build-engine.mjs", "CLAUDE.md"]
    },
    {
      date: "2026-12-25 19:15",
      agent: "Claude Code",
      phase: "R2 · efectos de tinta",
      done: "Todos los efectos rehechos con el estilo de la lámina de Daniel: estelas, golpes, sangre, polvo, ondas, poderes, estados, zonas, avisos y los nueve momentos grandes. Salen de una sola hoja de dibujos y son iguales en juego y editor. Effekseer ya no se descarga. Arreglados dos fallos viejos de la ciudad: un choque podía lanzarte a través de un muro y el especial de la katana podía dejarte dentro de uno.",
      notDone: "Sin probar en Android, gafas ni multijugador, ni medir fps en móvil.",
      next: "Que Daniel vea en el móvil los efectos y los golpes nuevos, y diga cuáles quiere más fuertes o más suaves. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: [
        "src/engine/ink-vfx.js",
        "engine/ink-vfx.js",
        "tools/vfx/tinta.py",
        "src/engine/physics.js",
        "engine/physics.js",
        "tests/unit/physics.test.js",
        "tests/e2e/verify-ciudad.mjs",
        "assets/vfx/tinta/",
        "index.html",
        "editor.html",
        "tests/unit/ink-vfx.test.js",
        "tests/e2e/verify-tinta.mjs",
        "02-DOCS/wiki/ftd/vfx-tinta.md"
      ]
    },
    {
      date: "2026-12-26 00:30",
      agent: "Claude Code",
      phase: "R2 · r2-6 (cargados y en el aire)",
      done: "Posturas de carga, golpes cargados y picados nuevos en las ocho armas cuerpo a cuerpo, iguales en juego y editor. El golpe sale de la postura de carga. Regla general para que la rodilla no pase hacia atrás. Atacar desde la voltereta ya no da un tirón.",
      notDone: "Sin probar en Android, gafas ni multijugador, ni medir fps en móvil. Tanegashima, shuriken, ofuda y golpes de pared, sin tocar.",
      next: "Que Daniel pruebe en el móvil los golpes cargados y en el aire, junto con el arco, el cuerpo y los combos, y diga qué quiere más o menos exagerado. En marcha: rehacer todos los efectos con el estilo de la lámina de Daniel (ficha vfx-tinta). Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: [
        "src/engine/gestures.js",
        "src/engine/ronin-rig.js",
        "index.html",
        "editor.html",
        "animaciones/anim-20261225-233000.json",
        "tests/unit/gestures.test.js",
        "tests/e2e/verify-cargados.mjs",
        "02-DOCS/wiki/ftd/armas-exageradas.md"
      ]
    },
    {
      date: "2026-12-25 23:30",
      agent: "Claude Code",
      phase: "R2 · r2-6 (yumi)",
      done: "El yumi dispara de perfil, con tres ráfagas distintas, tensado, tiro cargado con retroceso y ráfaga en el aire. Corriendo, las piernas siguen la carrera y el tronco apunta. Cuerda y flecha en la mano. Seis animaciones editables, iguales en juego y editor. Los cambios bruscos de rumbo se funden.",
      notDone: "Sin probar en Android, gafas ni multijugador, ni medir fps en móvil. Tanegashima, shuriken, ofuda, cargados y golpes en el aire cuerpo a cuerpo, sin tocar.",
      next: "Que Daniel pruebe en el móvil el arco nuevo, las siete armas cuerpo a cuerpo y el cuerpo, y diga qué quiere más o menos exagerado. Falta su opinión del aguante en las paredes. Después, golpes cargados y en el aire o r2-7 (2 o 3 cámaras para que elija), y r2-8.",
      files: [
        "src/engine/bow.js",
        "src/engine/ronin-rig.js",
        "src/engine/ronin-anim.js",
        "index.html",
        "editor.html",
        "animaciones/anim-20261225-230000.json",
        "tests/unit/bow.test.js",
        "tests/e2e/verify-arco.mjs",
        "02-DOCS/wiki/ftd/armas-exageradas.md"
      ]
    },
    {
      date: "2026-12-25 21:00",
      agent: "Claude Code",
      phase: "R2 · r2-6 (cuerpo, manos y siete armas)",
      done: "Malla y pesos nuevos del rōnin (hasta 4 huesos por vértice), puños modelados que agarran el mango, muñeca sin gancho y codo fuera del pecho. Combos nuevos en las siete armas cuerpo a cuerpo que faltaban. La rodilla ya no salta al acabar un golpe. El editor mueve el arma izquierda aparte. Taller de modelos adaptado.",
      notDone: "Sin probar en Android, gafas ni multijugador, ni medir fps en móvil. Cargados, golpes en el aire y armas de disparo sin tocar.",
      next: "Que Daniel mire en el móvil las siete armas nuevas, el cuerpo y las manos, y diga cuáles quiere más o menos exageradas. Falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: [
        "models/ronin.glb",
        "models/tools/malla_ronin.py",
        "models/tools/puno.py",
        "models/zmodel.js",
        "src/engine/ronin-rig.js",
        "src/engine/anim-sample.js",
        "index.html",
        "editor.html",
        "modelo.html",
        "tests/unit/ronin-malla.test.js",
        "tests/e2e/verify-armas.mjs",
        "02-DOCS/wiki/ftd/ronin-deformaciones.md",
        "02-DOCS/wiki/ftd/armas-exageradas.md"
      ]
    },
    {
      date: "2026-12-25 14:00",
      agent: "Claude Code",
      phase: "R2 · r2-6 (katana)",
      done: "Tres tajos de katana nuevos en el juego, el editor y la carpeta de animaciones: cuerpo a 58-60° tras el golpe (antes 11-12°), pies a 1,25-1,4 m, salto en el giro y final vivo que se corta al moverte. Mismo ritmo, distancia y enemigos alcanzados.",
      notDone: "Sin probar en Android ni medir fps. Falta que Daniel la apruebe. Resto de armas, daños y botones sin tocar.",
      next: "Que Daniel pruebe la katana en el móvil y diga si la quiere así, más o menos exagerada. Si le gusta, r2-6 sigue con maza y nitō. También falta su opinión del aguante en las paredes. Después, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: [
        "index.html",
        "editor.html",
        "animaciones/anim-20261225-130000.json",
        "tests/e2e/verify-katana.mjs",
        "tests/e2e/verify-editor-juego.mjs",
        "02-DOCS/wiki/ftd/katana-exagerada.md"
      ]
    },
    {
      date: "2026-12-24 19:20",
      agent: "Claude Code",
      phase: "Petición de Daniel · paredes y tejados",
      done: "El rōnin corre por las paredes (arriba y de lado) con aguante, sube solo a bordes y tejados y ya no clava la espada. Dos mejoras nuevas en el árbol (62) y Sandalias con aguante. La ventana se abre bajo los aleros y su aro sale entero.",
      notDone: "Sin probar en Android ni medir fps. Botones, mapas, gancho y animaciones de Daniel sin tocar.",
      next: "Que Daniel pruebe las paredes en el móvil y diga si el aguante le parece bien. Después sigue R2: r2-6 cuando apruebe la propuesta de katana, r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: [
        "index.html",
        "models/zmodel.js",
        "src/engine/player-ik.js",
        "src/engine/ronin-anim.js",
        "tools/iconos/dibujos.py",
        "tests/e2e/verify-paredes.mjs",
        "02-DOCS/wiki/ftd/andar-por-paredes.md"
      ]
    },
    {
      date: "2026-12-24 17:30",
      agent: "Claude Code",
      phase: "R2 · r2-1 y r2-5",
      done: "Recibir un golpe tiene postura propia (leve y fuerte, según la dirección) sin quitar control. La estela de las animaciones hechas a mano sale curva, igual en el juego y en el editor.",
      notDone: "Sin probar en Android ni medir fps. Animaciones de Daniel, daños y zonas de golpe sin tocar.",
      next: "r2-6, katana primero: enseñar a Daniel una propuesta antes de tocar sus tajos. Después r2-7 (2 o 3 cámaras para que elija) y r2-8.",
      files: [
        "index.html",
        "editor.html",
        "src/engine/ronin-anim.js",
        "src/engine/anim-sample.js",
        "tests/e2e/verify-ronin-golpe.mjs",
        "tests/e2e/verify-estela.mjs",
        "02-DOCS/wiki/ftd/animaciones-con-vida.md"
      ]
    },
    {
      date: "2026-12-24",
      agent: "Claude Code",
      phase: "R1 · r1-8 y cierre de la fase",
      done: "Daniel ha probado un ataque del editor en el juego: «Se ve igual». Fase R1 cerrada. Solo documentos.",
      notDone: "R2 sin empezar: espera el sí de Daniel.",
      next: "R2 · Animaciones con vida, empezando por r2-1.",
      files: [
        "roadmap-data.js",
        "02-DOCS/wiki/gdd/handoff.md"
      ]
    },
    {
      date: "2026-12-23 23:30",
      agent: "Claude Code",
      phase: "R1 · r1-5",
      done: "Pantalla nueva del editor según el boceto aprobado. Una fila con el arma y sus ataques, cuatro botones, «Más» y paneles que suben y se van. Tumbado y en PC también. El cuerpo entero se ve siempre, sin botones encima.",
      notDone: "Sin probar en un Android de verdad. Sin pestañas comunes con shaders y modelo, ni acceso desde el juego (no estaban en el boceto).",
      next: "Prueba de Daniel en su Android (r1-8).",
      files: [
        "editor.html",
        "tests/e2e/verify-editor-pantalla.mjs",
        "tests/e2e/verify-editor-toques.mjs"
      ]
    },
    {
      date: "2026-12-23 22:30",
      agent: "Claude Code",
      phase: "R1 · r1-1 a r1-4, r1-6, r1-7 y medida de r1-8",
      done: "El editor y el juego usan el mismo reproductor (0 cm de diferencia). Tocar elige sin mover. Codos activados de serie. Física clara y fiel. Quieto / Corriendo. Ocho huecos nuevos que se ven en el juego.",
      notDone: "Rediseño de la pantalla (r1-5): solo boceto. Sin probar en un Android de verdad. La muerte animada no vale en el asedio ni en la Cacería.",
      next: "Sí o no de Daniel al boceto y prueba en su Android.",
      files: [
        "src/engine/anim-sample.js",
        "src/engine/ronin-anim.js",
        "editor.html",
        "index.html",
        "tests/e2e/verify-editor-*.mjs"
      ]
    },
    {
      date: "2026-12-23 21:00",
      agent: "Claude Code",
      phase: "R0 · r0-5",
      done: "v1.9 publicada en main con el sí de Daniel. Antes: 420 pruebas unitarias, las 16 del juego y la web oficial simulada en móvil con los cinco mapas, sin errores.",
      notDone: "Sin medir fps en un Android. En la web oficial, el protagonista 3D sigue apagado por defecto.",
      next: "R1, el editor enseña lo que hace el juego: solo cuando Daniel lo diga.",
      files: [
        "CLAUDE.md",
        "02-DOCS/wiki/ftd/publicar-v1-9.md",
        "02-DOCS/wiki/gdd/handoff.md",
        "roadmap-data.js"
      ]
    },
    {
      date: "2026-12-23 20:15",
      agent: "Claude Code",
      phase: "R2 · r2-9",
      done: "Saltar obstáculos pequeños usa la animación del otro proyecto de Daniel, con mano izquierda y mano derecha. En diagonal apoya la más cercana al muro. La mano no resbala, las piernas no atraviesan el muro y el arma gira con el cuerpo.",
      notDone: "Sin probar en Android ni en gafas de verdad. Trepar muros altos sigue igual.",
      next: "Daniel prueba el salto y dice si se publica la v1.9 en main (r0-5). Después, R1: el editor enseña lo que hace el juego.",
      files: [
        "index.html",
        "src/engine/ronin-anim.js",
        "src/engine/ronin-rig.js",
        "models/ronin-clips.js",
        "tests/e2e/verify-vault.mjs",
        "02-DOCS/wiki/ftd/ronin-esqueleto-mixamo.md"
      ]
    },
    {
      date: "2026-12-23 12:30",
      agent: "Claude Code",
      phase: "R0 · r0-5",
      done: "v1.9 preparada en dev: número, fecha y notas. 418 pruebas unitarias y las 15 del juego en verde. Simulada la web oficial en móvil: los cinco mapas sin errores y sin archivos que falten.",
      notDone: "Sin publicar en main: falta el sí de Daniel. Sin medir fps en un Android.",
      next: "Con su sí, unir dev en main y comprobar la web oficial. Después, R1.",
      files: [
        "index.html",
        "version.json",
        "package.json",
        "02-DOCS/wiki/ftd/publicar-v1-9.md"
      ]
    },
    {
      date: "2026-12-23 12:00",
      agent: "Claude Code",
      phase: "R2 · r2-2, r2-3, r2-4 y r2-9",
      done: "22 huesos de largo fijo y 18 animaciones de Mixamo: guardia, andar, correr, frenar, saltar, caer, aterrizar, rodar y salir del dash. Los ataques no cambian. Con las 12 armas: ningún hueso se estira, las manos llegan al mango y el pie apoyado patina unas 7 veces menos.",
      notDone: "Sin probar en Android ni en gafas de verdad. Recibir golpes (r2-1) y ataques exagerados (r2-6) sin empezar.",
      next: "Daniel prueba en su Android la ciudad (r0-5) y las animaciones nuevas del rōnin. No empezar R1 ni publicar en main hasta que él lo diga.",
      files: [
        "src/engine/ronin-rig.js",
        "src/engine/ronin-anim.js",
        "models/ronin.glb",
        "models/ronin-clips.js",
        "models/zmodel.js",
        "index.html",
        "editor.html",
        "modelo.html",
        "tests/e2e/verify-ronin.mjs",
        "02-DOCS/wiki/ftd/ronin-esqueleto-mixamo.md"
      ]
    },
    {
      date: "2026-12-23 03:05",
      agent: "Claude Code",
      phase: "R0 · r0-4",
      done: "verify-fragua y verify-contratos pasan 10 de 10 veces cada una con el equipo cargado (antes la Fragua fallaba siempre así). verify-xr pasa 11 de 12: en la otra se cayó Chrome solo con el equipo cargado. Ninguna comprobación se ha quitado ni rebajado.",
      notDone: "r0-5 pendiente de Daniel. R1 sin empezar.",
      next: "r0-5: Daniel prueba la ciudad y la Campaña 2 en su Android. No empezar R1 ni publicar en main hasta que él lo diga.",
      files: [
        "tests/e2e/verify-fragua.mjs",
        "tests/e2e/verify-contratos.mjs",
        "tests/e2e/verify-xr.mjs",
        "tests/unit/puerto.test.js",
        "tests/unit/worm-boss.test.js"
      ]
    },
    {
      date: "2026-12-23 03:00",
      agent: "Claude Code",
      phase: "R0 · r0-3",
      done: "Robot de pruebas para cualquier equipo. Los fallos que encontró, arreglados: onis, minijefes y Ō-oni rodean muros; el Ō-oni salta también a azoteas; los arqueros tapados buscan sitio; los especiales de la kama y el shuriken ya no te dejan dentro de un muro; el Ō-oni baja del tejado si estás debajo; el ciempiés de la oleada 15 ya no se queda contra las casas; Karura vuela hasta ti si no llega andando; sin zombis aturdidos para siempre ni dando saltitos contra una casa; caer por fuera del borde te devuelve a un sitio libre. verify-c2 corregida. Cifras base de R3 repetidas en el plan.",
      notDone: "Sin probar en Android ni en un Linux de verdad.",
      next: "r0-4: causa de los fallos a ratos de verify-fragua y verify-contratos.",
      files: [
        "index.html",
        "tests/e2e/playtest-bot.mjs",
        "tests/e2e/verify-ciudad.mjs",
        "tests/e2e/verify-c2.mjs",
        "tests/unit/chrome.test.js",
        "CLAUDE.md",
        "02-DOCS/wiki/planes/que-se-sienta-bien.md",
        "02-DOCS/raw/worklog/2026-12-22-r0-ciudad.md"
      ]
    },
    {
      date: "2026-12-22 20:30",
      agent: "Claude Code",
      phase: "R0 · r0-2",
      done: "Buscador de caminos en src/engine/physics.js (casillas de medio metro en dos pisos, repartido entre fotogramas), navStep en index.html, wStuck y forZ corregidos. Jugador quieto en 48 sitios al azar de la ciudad: llegan 278 de 282 zombis en 40 s (antes 237 de 286).",
      notDone: "Sin probar en Android. Unos pocos zombis (4 de 282) siguen tardando más de 40 s en llegar; a esos los recoloca wStuck cuando ya no quedan enemigos por salir. r0-3 y r0-4 pendientes.",
      next: "r0-3: robot de pruebas para cualquier máquina (tests/e2e/playtest-bot.mjs): Chrome por variable o el de Playwright, aviso y corte a los 150 s sin enemigos por salir, correr en círculos y no dibujar. Repetir las cifras base de R3.",
      files: [
        "src/engine/physics.js",
        "engine/physics.js",
        "index.html",
        "tests/unit/physics.test.js",
        "tests/e2e/verify-ciudad.mjs",
        "CLAUDE.md"
      ]
    },
    {
      date: "2026-12-22 19:06",
      agent: "Claude Code",
      phase: "R0 · r0-1",
      done: "moveBody ya no empuja bajo el suelo ni dentro de una terraza (src/engine/physics.js). Red de seguridad en index.html con P.y < -0,6 y P.safe solo por encima del suelo. Prueba nueva verify-ciudad.mjs: dashes por los 5 mapas y recorridos al azar repetibles.",
      notDone: "Sin probar en Android. r0-2, r0-3 y r0-4 pendientes.",
      next: "r0-2: los enemigos se atascan tras la escalera del castillo. Primero la prueba que falla (en verify-ciudad.mjs, oleada real), después el arreglo en updateZombies/wSlide/wStuck.",
      files: [
        "src/engine/physics.js",
        "engine/physics.js",
        "index.html",
        "tests/unit/physics.test.js",
        "tests/e2e/verify-ciudad.mjs",
        "tests/e2e/chrome.mjs"
      ]
    },
    {
      date: "2026-12-22 18:40",
      agent: "Claude Code",
      phase: "Hoja de ruta v4",
      done: "Revisión del juego y del editor (17 partidas de robot, medidas de animación y pruebas táctiles en móvil simulado) y hoja de ruta reescrita: R0–R5 con causa, sitio, arreglo y prueba de cada tarea. Las tareas pendientes de F1, F2 y F3 pasan a las fases nuevas. Causa del jugador bajo el suelo encontrada.",
      notDone: "Código del juego y del editor sin arreglar todavía. Sin probar en Android ni en Quest.",
      next: "Worktree r0-ciudad y tarea r0-1.",
      files: [
        "roadmap-data.js",
        "roadmap.html",
        "02-DOCS/wiki/planes/que-se-sienta-bien.md",
        "02-DOCS/wiki/gdd/roadmap.md",
        "02-DOCS/wiki/gdd/handoff.md"
      ]
    },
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
