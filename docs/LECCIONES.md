# Lecciones

- 2026-12-09 · Con el modo Entrenando, anotar una serie en la semana actual cambia la pantalla del Gym (solo un ejercicio) y rompió gymdia, gymextra, visual y el humo · un e2e que anota series en vivo debe tocar «☰ Ver todo» (ayudante verTodo) antes de buscar cosas de la lista; tocarTexto quita ▶ ▾ ▸ del texto.
- 2026-12-10 · Achicar la ventana de «Pronto» con `empieza` rompió una prueba: lo de cada 30 días a futuro avisa 14 días antes a propósito · la ventana corta (cadaDias/4) solo para lo de cada 7 días o menos
- 2026-12-10 · «▶️ Reanudar» del menú ⋯ no se encontraba con tocarTexto (quita el ▶ y queda el selector de variación) · tocar esas opciones por data-accion; subido a regla en CLAUDE.md (2.ª vez)
- 2026-12-10 · nuevo.mjs falló una vez con «la cuenta nueva trae registros» (un día vacío de hoy) y pasó al repetir · es de tiempos, no de datos; el mensaje ahora muestra qué trae
- 2026-12-10 · El aviso «N semanas sin superar 3,5 × 10» seguía aunque Diego subió a 4 discos × 5: con 1RM estimado (Epley) es empate · superar = más 1RM, o más peso sin perder 1RM; revisar con los datos reales antes de adivinar
- 2026-12-12 · En el iPhone, al cerrar el teclado (serie del modo Entrenando) la barra de abajo y el ＋ quedaron pintados a media pantalla con la tarjeta asomando por debajo · lo fijo abajo se recoloca con un empujón de 1 px al soltar el campo (src/teclado.js); no se puede reproducir en Chrome sin ventana, se confirma en el celular
- 2026-12-12 · En GitHub falló voz.mjs («Audio a texto no está en el menú») sin tocar Voz: el grupo 🌱 del menú aún no abría · al abrir un grupo del menú en un e2e, reintentar hasta 3 veces con espera; en el equipo pasaba siempre
- 2026-12-12 · En gymdolor.mjs, «¿existe el botón?» decía que sí aunque el Desplegable estaba cerrado (deja el contenido en la página) · en e2e no usar cuantos() ni offsetParent para saber si se ve: tocar el título del desplegable o medir getBoundingClientRect
- 2026-12-14 · «Press plano (barra/máquina)» tomaba el salto de máquina (5 kg) · en `pasoDe` la palabra barra manda; revisar nombres con dos equipos al deducir por nombre.
- 2026-12-15 · motor.mjs falló 2 veces en GitHub (sin «dormir más») y en el equipo pasaba: lo sembrado en localStorage se podía pisar con un guardado de la app · al sembrar con p.ev, recargar y comprobar que quedó antes de seguir
- 2026-12-15 · Desde que tarjetas y desplegables pintan lo de adentro al abrirlos, lo cerrado no está en la página · en e2e, abrir la tarjeta (tocar [data-t=plegar]) antes de buscar algo de adentro; contar tarjetas con [data-t=tarjeta]
