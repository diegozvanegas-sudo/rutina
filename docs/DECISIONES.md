# Decisiones

## 2027-01-01 · ⚡ Minicut de 3 semanas al lado del corte de 6
- El corte agresivo escala tus planes; el minicut pone comidas fijas (`COMIDAS_MINI`, src/corte.js) y guarda tus planes enteros en `dieta.corte.antes.planes`: al terminar vuelven con las mismas cantidades, sin recalcular. Un plan del entrenador usado durante el minicut va a los guardados (`planesPropios`). Lo editado en los planes durante el minicut se pierde.
- La recarga come como un descanso: son solo 3 semanas. No se ofrece si algún día queda por debajo de 1.200 kcal.
- El Gym recorta solo un tercio de las series por ejercicio, desde la última fila (`src/minicut-gym.js`), y nadie sube de peso. Es un cálculo al mostrar: la rutina guardada no cambia, así que al terminar vuelve sola. Manda la descarga (no se recorta dos veces); core y calentamiento quedan igual. Los días de cada minicut quedan en `dieta.minis` para que las semanas pasadas no cambien.
- Imagen del mes: calendario con letras y cada menú una vez. 30 días completos seguidos no se leen y pasan el límite de imagen del iPhone.
- 🎯 Esta semana mide las calorías de esos días contra el plan del minicut, no contra la meta fija; al terminar quedan en `dieta.ultimoMini`.
- 🚶 Inclinada: 3 días por semana, después de la fuerza y nunca el día del partido (Diego lo eligió, en vez de los 5 días). Cuenta con el cardio del Gym.

## 2026-12-30 · 🏋️ El rol Cliente es la sesión «solo gym»
- Diego eligió ampliar el rol Cliente en vez de crear otro: Gym, Dieta, Suplementos, Progreso, Sesiones, Mi entrenador y Ajustes (cambia lo del 2026-12-23 y 2026-12-29).
- Progreso no le muestra plata, puntaje del día, retos ni cierre de la semana; Sesiones, solo calentamiento, estiramiento, fortalecimiento y el banco.
- Administrar decía «ve» en todo porque no contaba ese límite. Ahora solo ofrece lo que de verdad se le abre.
- «Ver como» un Cliente le muestra al admin ese mismo menú corto, con el botón para volver (cambia lo del 2026-12-23).

## 2026-12-29 · 👆 Gym Directo: anotar de un toque
- Tocar «¿Cuántas te quedaban?» guarda la serie; no hay botón Listo aparte. Diego probó una demo y lo eligió. El error se cubre con Deshacer, y dos toques seguidos cuentan como uno.
- Las reps vienen de tu serie anterior de hoy (en la primera, de la última vez). Si hoy sube el peso, viene el mínimo del plan: con más peso no se esperan las mismas reps.
- Vale en Directo y en las cuentas cliente, solo en la semana actual. Aprender y las semanas pasadas siguen con los campos de siempre.
- Se guarda igual que antes (un solo peso por ejercicio). Segundos, peso corporal y biserie se anotan como antes: van en la segunda parte.

## 2026-12-27 · ⚖️ Un solo peso de hoy y una sola forma de anotar
- El peso se calculaba en seis sitios y con molestia fuerte el Gym decía 55 kg y Hoy 65. Ahora todo lo pide a `src/peso-hoy.js`.
- Un entreno que no es hoy no cuenta la molestia, el sueño, el cansancio ni «Descargar hoy»: mañana pueden haber pasado. Sí cuentan la descarga de la semana, el plan de cuidado, el tope de la máquina y cuántos suben por día.
- Escribir más peso que el tope baja al tope en los tres caminos y avisa. Si la máquina sí da más, se cambia el tope.

## 2026-12-26 · ⛽ Tanqueos de la moto
- Van dentro del vehículo (`tanqueos`), no como movimientos de Finanzas con campos de más: el gasto es un movimiento normal y `t.mov` los une. Si el gasto se corrige o se borra en Finanzas, la tarjeta usa ese valor.
- El rendimiento solo sale de tanque lleno a tanque lleno; lo que se eche sin llenar se suma al siguiente. No se guarda calculado, así borrar uno no deja números viejos.

## 2026-12-24 · 🤝 Me deben: intereses que se suman
- Se elige en cada préstamo: no se suma, simple o compuesto. El total se calcula con los movimientos (`cuentaPrestamo`, finanzas-base.js) y no se guarda: así un pago borrado o dos equipos no lo descuadran. `p.monto` sigue siendo solo lo prestado.
- Suma por mes cumplido desde `p.desde`; lo que entra o sale a mitad de mes cuenta por sus días. Quien paga todo no debe el mes sin cumplir.

## 2026-12-24 · 💳 El día de cobro de un cliente es fijo
- Se cuenta desde «Primer cobro»: pagar antes o tarde no corre la fecha, y dos pagos el mismo día cubren dos períodos (`proximoCobro`).
- Los meses sin pago anotado no se vuelven deuda: tras un pago sigue el primer cobro que venga. Para cambiar el día, se cambia «Primer cobro».

## 2026-12-24 · 💾 Equipo sin espacio
- Se quitan primero `:antes` y luego `:base`, nunca los datos. Sin `:base`, la siguiente sincronización junta los dos lados (algo borrado puede volver).

## 2026-12-24 · Tareas: etiquetas propias
- Cada persona crea las suyas («Esperando», «Compras») con ＋ Etiqueta. Son un estado más: la tarea está en uno solo.
- Reemplaza lo del 2026-12-19 de no agregar «Esperando»: la app no trae ninguna de fábrica, así que solo ocupa espacio quien las crea.

## 2026-12-29 · 🆕 El cliente crea su cuenta con el código, y ve Dieta
- Antes las cuentas se creaban en Microrrutas. Ahora el enlace de la invitación abre «Crear mi cuenta» (`rutina_registrar`): correo y contraseña propia, acceso solo a Rutina, rol cliente y conectado a su entrenador.
- Es la única función sin sesión. Pide un código vivo de 12 caracteres (los de 6 no sirven aquí) y cada código crea una cuenta. No hay registro abierto: las cuentas se comparten con Microrrutas.
- El correo no se confirma (no hay envío de correos): alguien con código podría registrar uno ajeno. Antes de darle Microrrutas o subirle el rol a una cuenta así (`origen: rutina_codigo` en auth.users), ponerle una contraseña nueva. Las cuentas de entrenador se siguen creando en Microrrutas → Usuarios.
- El rol cliente también abre Dieta: ahí están las comidas que le publican (cambia lo del 2026-12-23).

## 2026-12-23 · Cuenta cliente: solo el gym
- El rol `cliente` abre Gym, Mi entrenador (ahí usa el plan) y Ajustes (para salir). El resto del menú no se abre ni por enlace. «Ver como» no le esconde el menú al admin: se mira el rol real. Al tocar Unirme se vuelven a leer los permisos en ese momento: el menú corto no espera a salir y volver.
- El día de esa cuenta no trae el texto para aprender (calentamiento largo, articulaciones, análisis). Siguen el peso, las series y lo que cambia el peso de hoy (sueño, energía, descarga, dolor).
- Al abrir un día de la semana actual ve un solo ejercicio, con el botón Listo y el descanso en grande. Historial, técnica, notas y «máquina ocupada» están en Más. «Ver todo» sigue mostrando el día entero. No hace falta poner el reloj en marcha.
- No se hizo un segundo ambiente ni un proxy de la clave de IA. La cuenta cliente no ve el formulario de la clave.
- El servidor guarda del resumen solo series, peso, fuerza, sueño y check-ins. Un código nuevo tiene 12 caracteres; los de 6 que ya se mandaron siguen sirviendo. Ocho intentos fallidos en 15 minutos piden esperar. El error vuelve en el resultado: un `raise` desharía el conteo.

## 2026-12-23 · Día de gym: Directo o Aprender
- Directo dice qué hacer hoy (series, peso, reps y descanso). El porqué queda en «Ver por qué». Si la máquina no da más, esa línea sigue a la vista porque cambia el peso.
- Lo eligen el admin y diegozvanegas@gmail.com, en el día (Modo). Se guarda en `config.gymModo`. Sin elección, ellos siguen en Aprender y las demás cuentas van en Directo.
- No se hizo un modo distinto por cliente del entrenador: cada cuenta usa el suyo (no aplica por ahora).

## 2026-12-07 · IA: medir y elegir modelo, sin MCP ni "orquestador"
- La app llama a la IA en un solo sitio (`src/ia.ts`), siempre a pedido de la persona y con su propia clave. No hay
  herramientas, agentes ni código generado que ejecutar, así que no se montó MCP, sandbox, registro de skills ni router:
  serían piezas vacías que mantener.
- Los cálculos ya los hace el código (motor, contexto, tablero, flujo); la IA solo recibe el resumen.
- Medido con el ejemplo: semana ≈ 960 tokens, asesor ≈ 540, gastos ≈ 410. La entrada cuesta < US$ 0,005 por llamada;
  lo caro es la respuesta. No se recortaron los prompts: `tests/prompts-tamano.test.mjs` avisa si crecen o repiten líneas.
- El caché de prompts de Anthropic no sirve aquí (instrucciones cortas, cada pregunta distinta).
- Sí se hizo (`src/ia-uso.js`): modelo por tarea (Opus para semana, gastos y asesor; Sonnet con esfuerzo bajo para
  ordenar notas), medición de cada llamada (🤖 Uso de IA en Mi vida) y respuesta guardada 24 h si el pedido es idéntico.

## 2026-12-12 · Predicciones: el modelo nuevo compite con el de antes
- Peso (recta vs. recta que pesa lo reciente), fuerza (recta vs. curva que se frena) y gasto del día a día (promedio plano
  vs. perfil por día de semana, quincena y mes) se prueban contra el pasado de la persona; se usa el que menos se equivoca.
  En empate o con pocas pruebas queda lo de antes. Así una mejora nunca empeora lo que ya funcionaba.
- Fuerza sin semanas de descarga; llegada a la meta con tope de 6 meses y frenada (25 kcal/día menos por kg perdido);
  carga con 10 − RIR; gasto real con ± kcal. Proyección del mes: mezcla el ritmo del mes con el de los 3 anteriores.
- No se hizo: carga con promedios exponenciales ni ingresos variables (no aplica por ahora).

## 2026-12-19 · Tareas: un estado en el medio
- «Haciéndolo» vive en la misma tarea (`haciendo: true`), entre Por hacer y Hechas. No es otra lista.
- El círculo sigue marcando hecha de un toque. Pasar a Haciéndolo no usa ese círculo.
- No se agregó «Esperando» ni «Algún día»: en el celular tres pestañas ya se parten en dos renglones.

## 2026-12-22 · Tareas: ▶ en la fila
- En Por hacer, ▶ pasa la tarea a Haciéndolo sin abrirla. El círculo sigue dando la tarea por hecha.

## 2026-12-20 · Copiar la nota del aviso
- En el aviso de arriba, «Copiar» lleva solo la nota (el enlace o el texto largo). «Toca hoy» no entra: eso no se pega en observaciones.
- Una nota corta no muestra el botón. El mismo botón está al abrir el recordatorio, porque en esa pantalla el aviso de arriba no sale.
- Si la nota es solo un enlace, «Abrir» lo abre de un toque. «Copiar» sigue llevando solo la nota.

## 2026-12-19 · Tope de máquina
- Si la meta quiere un peso que la máquina no tiene, no se inventa: se queda en el tope, el mismo rango de reps, y se avanza con 15 s menos de descanso (hasta 60 s). Si el descanso ya es corto, se baja en 3 segundos. El siguiente paso (otros 15 s, o otra forma) queda como plan B.
- Los cuatro que ya se saben (pantorrilla y extensión 134 kg, laterales 91 kg, apertura pecho 134 kg) aplican solos. En el resto de máquinas se pregunta al querer subir. La barra no se pregunta. La respuesta vive en `config.topesMaquina`: un número es el tope, 0 es «sí hay más».
- Si la tarjeta igual pide el kilo de más (porque se dijo que sí había más), el botón «La máquina no tiene más peso» guarda el último peso como tope, baja el peso ya escrito si todavía no hay reps y muestra el plan B.
- El número se pone en la parametrización del ejercicio (Editar → ⋯) y también en la tarjeta del entreno. Vacío vuelve al de siempre. 0 = esta máquina no tiene tope. Pierna A y Pierna B, si se llaman igual, guardan el mismo número.

## 2026-12-19 · Gym en Anotar rápido
- Solo el día que toca entrenar, en su propio botón redondo (🏋️), al lado del ＋ (antes iba encima y tapaba dos filas). No dentro de la hoja de Anotar: esa ya trae gasto, tarea, peso y comida.
- La hoja ya no es un texto. Cada ejercicio trae el peso de la última vez y una casilla por serie del plan. ＋ agrega otra serie (hasta 8). Cada fila guarda su propio peso.
- El peso pasa solo al día al abrir la hoja. Si lo cambias, al cerrar y volver a abrir sigue ese, no el sugerido. Las reps pasan al guardar, al cerrar o al abrir el día. Un peso sin reps no cuenta como sesión hecha.
- La unidad (kg o discos) es la de la última vez. Un kg que la hoja guardó sola, sin reps, no pisa los discos. Si la cambias en la casilla, se queda.
- «Te quedaban» se elige en cada serie que llenes, no una vez para todas. Si dejas el peso vacío, se usa el de la última vez.
- No arranca el reloj ni el descanso: es para anotar un entreno que ya pasó. La biserie y los segundos siguen en el día. No se pisa lo ya anotado.
- Lo guardado es el mismo registro que «＋ Serie». Si llenaste todo lo que se ve, se abre el día.

## 2026-12-19 · Series de más y RIR obligatorio
- Una serie anotada por encima del plan cuenta en el volumen, la lista y la decisión. El plan no crece: la próxima sesión sigue pidiendo las series de siempre.
- Si esa serie de más quedó más floja que las del plan, esa es la que manda: no sube el peso y la meta baja la serie más floja.
- «＋ Serie» no guarda si no elegiste «Te quedaban». En segundos no se pide. La ronda de la biserie no se bloquea: el RIR se elige después, en los chips.

## 2026-12-19 · Plan del día y caminada
- La tentativa es la rutina de esta semana, la misma de Editar. Cambiar series congela las semanas pasadas. No hay un segundo plan.
- Si la casilla de la serie queda vacía, se anota el mínimo del rango (8 si el plan es 8-12). Si escribes un número, manda ese número.
- La caminada (30 min, velocidad 3,5–4, inclinación 15) llena el cardio de ese día: minutos 30, velocidad 3,5, inclinación 15 y la nota guarda el rango. No cambia el cardio de los otros días.

## 2026-12-14 · 🎯 Gym: una sola decisión por ejercicio
- Del prompt del «motor de progresión» se tomó lo que faltaba y se adaptó; no se crearon 9 servicios: un archivo
  (`src/decision-gym.js`) ordena lo que ya existía (descarga > vuelta > cuidado > semáforo > baja > sube > reps > mantén).
- El registro guarda un solo peso por ejercicio: durante el entreno no se cambia el peso entre series (dañaría el
  historial); la siguiente serie ajusta reps o descanso y el peso nuevo queda para la próxima vez.
- Peso corporal: nunca sube el peso; se compara por reps (el peso del día cambia con la dieta). Sin asistidos ni lastre.
- No aplica por ahora: libras, peso por lado, tablero con filtros y mapas de calor, explicaciones con IA.

## 2026-12-25 · Frontend: mejorar por etapas, sin rediseñar
- Ya había tema, piezas y pruebas: se unificó lo suelto en vez de rehacer. Letra y esquinas con nombre en `tema.ts`, con los mismos valores.
- Lo secundario se pliega, no se quita: movilidad, articulaciones, ejercicios en Hoy, alimentos y las listas de Editar → Pantallas.
- «Cuida tus articulaciones» viene cerrada y se abre si hay una molestia reciente. El perfil de Progreso sigue abierto mientras falten datos.
- No aplica por ahora: otra librería de interfaz, de tablas, de formularios o de estado.

## 2026-12-25 · Skills de frontend: un solo juego, global
- Diego las quiere iguales en todos los proyectos: quedan las de `~/.claude/skills` y se quitaron las copias de Rutina, que tenían el mismo nombre.
- Lo propio de la app pasó a `docs/FRONTEND.md`; medir y comparar pantallas, a `tools/`.

## 2026-12-27 · ＋ Día extra en el Gym
- Va en su fecha (`dias[fecha].extra`) y no en la rutina: así no cambia el plan ni las semanas pasadas, y se sincroniza con el día.
- Ejercicios con ids propios: con los del plan, repetir Empuje la misma semana mezclaba las series y marcaba como hecho el día original.
- Suma al volumen, al historial, a la carga, a la comida y a los días seguidos. No suma a los días del plan: uno de más no tapa uno que faltó.
- Quitarlo deja las series guardadas sin mostrarlas, para poder deshacer. Uno por día. «Otra actividad» (correr, bici, nadar) queda para después.

## 2026-12-31 · 🔥 Noche: el rediseño va como tema, no pantalla por pantalla
- Dato grande arriba, espacios de 8 en 8, 4 tamaños de letra, foto de fondo, vidrio y luz cálida. Se aplica desde `tema.ts` y no en las pantallas: así 🌙 Clásico queda igual.
- Es el diseño por defecto; Clásico se elige en Ajustes → Cómo se ve, en cada equipo. Sirve también si el celular va lento con el vidrio.
- Tarjetas con 16 px de margen interno en el celular y 24 en PC: con 24 en el celular cabía muy poco.
- La foto es de dominio público (CC0) y va dentro de la app, para que se vea sin internet.
