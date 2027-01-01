# Harness decisions

- Accepted plan `50c93d4c7f5f244ea074281a999032d93efb335fd40517c30c92bfb55655a5b5`.
- Project kind: software.
- SDD: selected.

## 29 nov 2026
- Los clips del editor cambian pose y golpes; el poder del ataque sale siempre de `ATK`.
- En la ofuda, la rareza da más talismanes a tu alrededor, más seguimiento y más básicos montado; el afilado solo sube el daño (Daniel, 27 dic 2026; antes subían también alcance, explosión y cadencia).
- Exportar animaciones a GitHub sin guardar claves en el navegador.
- El giratorio de katana de Daniel se queda sin corte de viento.

## 30 nov 2026
- Las cartas mejoran lo que tienes; reemplazar es una rareza (5 % de las tandas). Las fusiones liberan una ranura.
- Hay progreso permanente: oro, árbol y prestigio.
- El mapa de prestigio se desbloquea al superar la oleada 20 (dos jefes). Segundo mapa: bosque de sakura con islas flotantes, con colores propios (imagen de Daniel).
- El bosque se abre al superar la oleada 20, es mucho más difícil y sus zombis trepan; se dibuja en tinta japonesa (Daniel).
- La ofuda solo dispara en el aire sobre la grulla (Daniel).
- Los 12 estilos cambian combo y mecánica; nv 2 y 4 son +10 % de daño, nv 3 y 5 mejoran la mecánica.

## 1 dic 2026
- La partida normal empieza con 4 armas (katana, nitō, yumi, tanegashima); las demás se ganan con 200 bajas cada una (Daniel).
- La forja se explica una sola vez con un cartel animado casi sin texto (Daniel).
- El bosque de sakura solo se gana superando la oleada 20 en las azoteas, también en las versiones de pruebas (Daniel). Sustituye al atajo de dev.
- Los mapas se editan en Blender con un addon propio, por fases; no se rehace el juego en un motor (Daniel).

## 8 dic 2026
- El Modo Historia vive dentro de `index.html` como un modo más (`TRAIN.story`, igual que dojo y asedio); prohibido un HTML aparte (Daniel).
- El Callejón de Duelo se hizo en código como mapa 2 (`ALLEY_B`), porque `MAPJ` solo admite el bosque; se pasará a Blender cuando el formato lo permita.
- Con un enemigo fijado (◎), GANCHO tira hacia él (gancho ofensivo); sin fijar, el gancho de siempre a los tejados.
- La guardia tiene su clip editable en el editor (ranura `katana:guard`); si no está activo, el juego usa una pose de serie igual.
- El Hito B no empieza hasta que Daniel valide el Hito A en su Android.
- (21:00) **Se descarta el Modo Historia** (Daniel: «no me acaba de gustar nada»). Se quita del juego. El roadmap pasa a ser de survivor hack-and-slash: combate más claro → contenido y progresión → rendimiento móvil.
- Sin parry ni guardia: hay demasiados botones. La defensa es el dash con su esquiva perfecta.
- El botón LANZAR sigue siendo uno solo. Primero lanza el especial; si está recargando, gasta una de 2 cargas de dash que vuelven de una en una (1,25 s). Afecta también a la Arena (Daniel).
- De Historia se reciclan solo ideas para la Arena: avisos 危, postura y ejecución en jefes, y game feel por niveles.

## 13 dic 2026
- Mesa AR: la zona de juego siempre se dibuja a mano, sobre cualquier superficie; su tamaño decide cuánto mapa se ve y se juega desde cualquier lado (Daniel).
- Mesa AR: lo que se dibuja depende de la ventana de la mesa, nunca de la cabeza. Así no hay popping.
- Mesa AR: el borde va en `THREE.ShaderChunk` y solo actúa en AR; el juego normal no cambia.
- La interfaz no lleva kanji: cada símbolo es un dibujo que se entiende sin leer (Daniel).
- Los términos del juego van en español; armas, dioses y jefes conservan su nombre (Daniel).
- El árbol del rōnin se dibuja como un árbol; en la Mesa AR sale entero de una vez (Daniel).
- Mesa AR: las cartas se eligen a puñetazos o con el láser, que elige al soltar el gatillo (Daniel).

## 23 dic 2026
- Editor: los puntos de codos y rodillas van activados de serie, con su botón a la vista (Daniel).
- Editor y juego leen las animaciones con el mismo código. No se escribe otro en ninguno de los dos.
- Editor: «Arcos» y «Pies» van siempre puestos, porque el juego siempre los usa.

## 27 dic 2026
- El mapa 1 son cuatro islas flotantes según la lámina de Daniel; sustituye al bosque de sakura. El vacío es de verdad: caer quita un 10 % de vida y los enemigos que caen mueren (Daniel).
- Andando no te caes nunca, tú ni los enemigos: solo con salto, dash, especial o un golpe (decidido por el agente, para que en el móvil no sea un castigo).
- En las islas siempre es de día, aunque la noche de niebla esté encendida. Allí la niebla es clara y no oscurece (Daniel pidió niebla en ese mapa).
- Las sombras del sol se rehacen una imagen sí y otra no (Daniel). Se queda porque la imagen sale igual y ahorra entre 0,7 y 2,3 ms en un móvil simulado.
- El editor de mapas en Blender se retira: solo editaba el bosque. No se borra.
- La niebla de la noche se queda en el suelo: al subir a un tejado o a una copa no sube contigo (Daniel). Arriba queda un velo fino.
- Una mejora de rendimiento de la lógica solo se queda si la misma partida, con la misma semilla, sale idéntica y gana más que el ruido (15 %).
- Efectos de las armas según las láminas de Daniel: arco abierto con el filo que quema; la rareza añade cosas al borde y cada arma tiene su firma. Los anillos cerrados quedan para los enemigos.
- El kanabō del rōnin tiene modelo nuevo (Daniel). El del Ō-oni se queda igual.
- Monturas de la ofuda: el animal lo da el dios de la bendición del especial; sin dios, la grulla (lámina de Daniel). Solo cambia el aspecto. Jabalí para Hachiman y carpa para Benzaiten, propuestos por el agente porque no salían en la lámina y aprobados por Daniel.
- La noche de niebla es una prueba de ambiente que pidió Daniel: opcional, encendida solo en `dev`. El estilo de papel no cambia hasta que él elija.
- Básico de la ofuda: los talismanes giran a tu alrededor, el que acierta vuelve y el que falla tarda más; en común casi hay que apuntar (idea de Daniel). Números en `ftd/ofuda-equilibrio.md`.

## 26 dic 2026
- Los efectos se ven a través; los avisos de peligro no se aclaran (Daniel pidió lo primero).
- Cada acción sale del color de su bendición. Lo de los enemigos, siempre en rojo.
- El arma se reconoce por sus destellos: común ninguno, rara azules, épica morados, legendaria dorados y del color de la bendición; mejor afilada, más (Daniel). La legendaria Divina y la Terrorífica tienen remate propio.
- Talismanes de la ofuda: la forma dice el dios y el borde, la rareza (láminas de Daniel). La estela, más fina que en las láminas, para ver la pelea.

## 25 dic 2026
- La rodilla nunca pasa hacia atrás: la regla está en `SRRIG.solve` y vale para todas las animaciones.
- Los efectos siguen la lámina de tinta de Daniel. Salen de `SRINK`, iguales en el juego y en el editor.
- Effekseer sale del juego y se borra del repositorio (Daniel dijo que sí).

## 28 dic 2026
- Sonidos: solo se salvan los cortes de espada; lo demás se cambió entero (Daniel). Se eligen escuchándolos con modelos en el PC y se tocan lo mínimo.
- Los efectos visuales se quedan como están (Daniel).
- Las salas usan servidores MQTT públicos como relevo, con lo enviado cifrado con el código de la sala. Sin cuentas ni claves guardadas.
- Entre jugadores se puede elegir cualquier mapa; en el Asedio, solo los abiertos.
- En el Asedio entre amigos manda el anfitrión; sin arañas ni Ōmukade, porque sus hilos y segmentos no viajan por la red.

## 29 dic 2026
- El protagonista 3D y la noche de niebla vienen encendidos en la web oficial (Daniel). Cambia lo decidido el 14 dic, cuando el 3D se quedó apagado. A quien ya jugaba se le encienden una vez; los números de daño siguen apagados.
- Los ojos rojos de los enemigos también vienen encendidos en la web oficial, desde la v1.12 (Daniel).
- Las Islas de los cerezos están siempre al atardecer (Daniel). Antes eran de día.
- Los huertos se rompen y dan un cofre de oro al acabar con todos (Daniel). Una vez por partida, sin que vuelvan a crecer, y los enemigos no los rompen (elegido por Claude; Daniel puede cambiarlo).

## 1 ene 2027
- Los `?v=` de las páginas son la huella del contenido de cada archivo y los pone un script, nunca una persona ni un agente. Antes se olvidaban.
- El juego no arranca con archivos de versiones distintas: se actualiza solo. Tras 5 intentos arranca con lo que haya, para no dejar a nadie fuera (elegido por Claude; Daniel puede cambiarlo).
- Un navegador sin gráficos 3D ve un aviso y no se manda a Sentry: casi siempre son robots (elegido por Claude).
