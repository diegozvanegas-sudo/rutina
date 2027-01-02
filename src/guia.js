// 📖 Guía de la app: qué hay en cada sección, cómo se conecta todo, un día con la app, tus datos y los roles. Es para
// cualquiera que la use (sin datos de nadie). Cada sección del menú (SECCIONES de src/orden.js) DEBE tener su entrada aquí:
// la prueba tests/guia.test.mjs falla si falta. La pantalla está en src/react/pantallas/Guia.tsx

// Cada sección: para qué sirve (una línea) y lo que puedes hacer
export const SECCION = {
  hoy: { para: 'Tu tablero del día: lo que toca ahora y cómo vas.', puedes: ['Ver tu puntaje del día (sobre 100) y lo que te falta', 'Tarjetas de lo que toca a esta hora: entreno, comidas, sueño, ánimo, plata, cierre de la noche…', '🗓️ Mi día por horas: lo de ahora y lo que sigue; toca un bloque para moverle la hora o quitarlo', '💸 Cuánto puedes gastar hoy hasta el próximo pago, y 🔋 qué tan listo estás para entrenar (0-100)', 'Control del día: las 4 cosas que más te acercan a la meta', '🌧️ ¿Día malo?: deja solo lo mínimo y el gym en 30 minutos suave', 'Elegir qué tarjetas ves y en qué orden (✏️ Editar → Pantallas)'] },
  calendario: { para: 'El mes con lo que toca cada día.', puedes: ['Festivos de Colombia, fases de la luna, equinoccios y solsticios', 'Qué día hay gym, fútbol o descanso', 'Tocar un día para ver su detalle'] },
  progreso: { para: '¿Voy mejor que hace un mes? Aquí lo ves con datos.', puedes: ['🧠 Lo importante esta semana: el motor de la app decide solo, sin Claude (sueño, proteína, peso, articulaciones, descarga, estancados); prende el motor en el PC para que calcule con todo tu historial', '🧪 A cada decisión: ✓ Lo hago, ⏰ En 7 días o ✕ No; a los 14 días te dice si funcionó y aprende qué te sirve', '🗺️ Mapa de tus músculos de la semana (toca uno) y 📅 tu año deportivo', '📊 Tablero: objetivo, cuerpo, entreno, proteína, actividad y recuperación con su línea de 8 semanas (toca una ficha para ir a su sección)', '🏅 Tu perfil de deportista (objetivo, años, lesiones) y 📋 qué tan completos están tus datos: lo que falta, la app te lo pide', 'Indicadores de 7, 30 y 90 días: puntaje, constancia, peso, gym, ahorro', 'Revisión y cierre de la semana', 'Qué te funciona, experimentos y retos', 'Gráficos de sueño, partidos, fuerza, cardio, metas y plata'] },
  vida: { para: 'Tu vida completa en una pantalla, para mejorar 1 % al día.', puedes: ['Tu año en cuadritos y tu vida en semanas', 'Rueda de la vida y qué te sube el ánimo', '🎯 Metas grandes: hasta 3, con su avance y un paso por semana (lo marcas en Hoy)', 'Trabajo e ingresos y el diario de decisiones', 'Revisión con IA (la clave queda solo en tu equipo)'] },
  energia: { para: 'Prácticas cortas para subir o bajar la energía según el momento.', puedes: ['Una práctica sugerida para ahora mismo', 'Pasos, por qué funciona y cuándo el video exagera', '✓ Lo hice hoy, ⭐ favoritas, ⏱ temporizador y tu racha'] },
  voz: { para: 'De la voz al texto, sin escribir.', puedes: ['Dictar en vivo', 'Pasar un audio (nota de voz de WhatsApp, mp3) a texto en el mismo equipo', 'Guardar el texto como nota'] },
  notas: { para: 'Un bloc de notas que se guarda solo.', puedes: ['Notas con formato, fijadas arriba y con buscador', 'Carpetas y etiquetas (en «Filtrar»)', 'Compartir por WhatsApp y papelera de 30 días'] },
  imagenes: { para: 'Tus imágenes importantes en Google Drive y en el equipo.', puedes: ['Infografías, fotos de comida, técnica y progreso por álbum y etiqueta', 'Verlas sin señal', 'Antes y después lado a lado'] },
  hojas: { para: 'Hojas de vida listas para enviar, sin pelear con el formato.', puedes: ['Llenarla por partes: datos y foto, perfil, experiencia con ascensos, formación, herramientas, idiomas, fortalezas y referencias', 'Verla en vivo y descargarla en PDF: 🎨 diseño (con foto y colores) o 📄 portales de empleo (solo texto)', 'Aviso si no cabe en una página: qué parte se pasa y por cuánto', 'Frases de ejemplo por cargo, varias hojas guardadas y respaldo en .json'] },
  manana: { para: 'La primera hora del día, en orden.', puedes: ['Checklist de la mañana (cada toque guarda la hora)', 'Una espera con cuenta regresiva antes del desayuno (por ejemplo, después de un medicamento)', 'Tus 3 prioridades del día y hábitos con texto'] },
  metas: { para: 'Las metas de la semana y las de cada día.', puedes: ['Esta semana: entrenos, pasos, calorías, sueño, agua y lectura, se cuentan solas', 'Agua, pasos, calorías, lectura y tiempo de pantalla', 'Historial de 7 y 30 días'] },
  estudiar: { para: 'Aprender sin internet, con un plan del día.', puedes: ['Plan según los minutos que tengas: repasos y lecciones', 'Cursos por área con lecciones, práctica, mapa y proyecto', 'Repaso con tarjetas', '📚 Libros: resúmenes para consultar'] },
  dieta: { para: 'Qué comer hoy según tu entreno, y tu peso.', puedes: ['🍽 Hoy: el plan que toca (pierna, torso, fútbol, descanso o recarga) y marcar lo que comes', '📋 Planes: editar y recalcular cada plan con tu peso', '⚖️ Peso: peso, medidas, meta y controles de composición', '🔄 Equivalencias: cambiar un alimento por otro con los mismos macros', '🖼️ Imagen de tus comidas completas: la de hoy, la semana (7 días) o el mes (30 días)', '🔥 Corte: ⚡ minicut de 3 semanas con sus comidas (el Gym baja las series solo), o el agresivo de 6, y 🌿 Energía y hormonas', '🍟 Antojos: qué hacer cuando llegan las ganas', '🥤 Jugos: 10 mezclas con ingredientes, cuándo tomarlas y lo que de verdad hacen'] },
  suplementos: { para: 'Lo que tomas y que no se te olvide.', puedes: ['Marcar lo de hoy o lo de ayer', 'La constancia de cada uno', 'Avisos en el calendario y pasarlo a Compras cuando se acaba'] },
  finanzas: { para: 'Tu plata: lo que entra, lo que sale y lo que viene.', puedes: ['➕ Registrar gastos e ingresos; 📊 Mes y 📈 Resumen', '↕ Ordenar categorías, 📌 fijar tus atajos y ordenar las pestañas (en ⋯ Más)', '🎯 Presupuesto por categoría, 🔁 Fijos y 🐷 Ahorro', '📅 Lo que viene: los próximos 30 días', '💳 Deudas: tarjetas, créditos y lo que debes a personas, con plan para salir de todas', '🤝 Me deben: si no te pagan el interés del mes, se puede ir sumando (simple o compuesto, en Editar datos del préstamo)', '⏳ 72 h antes de comprar', '🏦 Extracto del banco, 🤖 Analizar y 🛟 Plan B', '🧑‍💼 Asesor: tu asesor financiero con IA (ahorro, deudas, inversión, patrimonio y educación desde cero)'] },
  compras: { para: 'La lista del mercado y tus deseos.', puedes: ['Mercado por categoría, con lo que más compras a un toque', '🥗 El mercado sale solo de tu plan de Dieta, con cantidades', '✨ Deseos con prioridad y la regla de esperar 30 días'] },
  recordatorios: { para: 'Que nada se te pase.', puedes: ['📋 Resumen: lo que toca, los próximos 7 días y cómo vas', 'Recordatorios cada X días, meses, km o una fecha al año, con hora y valor', 'En ⋯: posponer, omitir esta vez, pausar o marcar ⭐ importante', '✅ Tareas: crear con fecha opcional, editar, marcar, reabrir y borrar (también desde ＋ Anotar), y ＋ Etiqueta para crear las tuyas («Esperando»)', '⛽ Tanqueos de la moto (desde ＋ Anotar): km, galones, cuánto rinde y el gasto en Finanzas', '🕘 Historial de todo lo hecho; eventos, pagos de Finanzas y tu círculo con cumpleaños', '＋ Nuevo: ideas y paquetes listos como 🧽 Rutina del hogar'] },
  adulto: { para: 'Lo que hace que la vida de adulto funcione sola.', puedes: ['🧽 Hogar: lo de cada día, semana y mes', '🍚 Cocinar, 🏠 Casa, 🔋 Sin agotarte y 🧠 No olvidar', '🛒 Compras sin gastar de más', '🆘 Emergencia: tus datos, solo en tu celular', '💡 Trucos para marcar «ya lo hago»'] },
  lugares: { para: 'Los lugares que visitaste y los que quieres visitar.', puedes: ['Mapas propios: mundo, Colombia, Brasil y Antioquia (sin internet después de abrirlos una vez)', 'Anotar cada visita'] },
  gym: { para: 'Tu entrenamiento: anotar, progresar y no estancarte.', puedes: ['Cada día con sus ejercicios: peso, reps y el descanso que corre solo', '＋ Día extra: un entreno que no está en tu plan, para hoy o un día de esta semana (repetir un día o armar uno libre); vale solo ese día', '🎯 Modo Entrenando: al empezar solo ves el ejercicio en el que vas, con el descanso en grande (−15 / +15), ‹ › o deslizar para cambiar, la pantalla prendida y 🏁 Listo al final («☰ Ver todo» muestra el día entero)', '🚦 Antes de entrenar: sueño, energía, trago, tiempo y (opcional) estrés, dolor muscular y ganas → hoy a full, normal o suave', 'La meta de cada ejercicio (cuándo subir peso) y la versión corta si tienes poco tiempo', '🎯 Una sola decisión por ejercicio: ⬆️ sube, ➕ suma reps, ➖ mantén, ⚠️ atención, ⬇️ baja, 🔻 descarga o 🛡️ cuida, con el peso de hoy, «Ver por qué» (factores, confianza y plan B) y «Usar» para ponerlo en el campo', 'Directo: el admin y diegozvanegas@gmail.com lo eligen en el día (Modo). Ahí solo se ve qué hacer; el porqué sigue en «Ver por qué». Las demás cuentas van en Directo', '👆 En Directo anotas de un toque: peso y reps vienen llenos (− y ＋ los cambian) y al tocar cuántas te quedaban se guarda la serie y corre el descanso. Hay Deshacer, y tocar una serie hecha la corrige o la borra', 'Cuenta cliente: el menú es Gym, Dieta, Mi entrenador y Ajustes. Al abrir el día ve un ejercicio. Historial, técnica y notas están en Más. El día no trae el texto para aprender', '📈 Doble progresión: con el mismo peso, más reps en total también cuenta como avanzar; 🤸 con tu peso corporal (dominadas, fondos, flexiones) nunca pide subir peso, solo reps', '⚖️ Salto de peso por ejercicio (mancuerna 2 kg, máquina 5 kg, barra 2,5 kg; se cambia en Editar): nunca te pide un peso que no existe', '🔋 Reps en reserva (RIR) en cada serie, y tras cada serie qué hacer en la siguiente; en ⭐ Cómo te fue, si cumpliste lo recomendado', '🛡️ Semáforo: con molestia (🤕 y dónde), mal sueño o poca proteína no sube el peso; y 1-2 ejercicios para cuidar codos, hombros, rodillas y tobillos', '🧘 Movilidad en 🔥 Calentamiento: tu lista para marcar y 🖼️ guías con imagen (espalda, tren inferior, cuello y rostro) para usar como tu lista', '📊 Resumen: 🧭 revisión de la semana por músculo, fuerza y progreso', '🎚️ Suben máximo 1 (corte), 2 (mantenimiento) o 3 (volumen) por sesión, +5 % por vez; ✓ del plan de articulaciones y la carga semanal de cada una con el fútbol', '✅ Informe al terminar la sesión y 📈 historial de cada ejercicio por 4, 8, 12 semanas, 6 meses o el año', '✏️ Editar este día: nombres, series, orden y ejercicios desde esta semana (las pasadas quedan como las hiciste)', '📆 12 semanas, 🔻 semana de descarga y 🏠 en casa'] },
  panel: { para: 'Para entrenadores: tu negocio en una pantalla.', puedes: ['A quién atender hoy', 'Pagos y valoraciones de todos tus clientes', '🎨 Tu marca: nombre, color y logo que ve tu cliente'] },
  clientes: { para: 'Para entrenadores: cada cliente con todo lo suyo.', puedes: ['Datos, pagos, rutina, ciclo y comidas de cada cliente', 'Seguimiento y check-ins', 'Conectar su app y compartirle su plan'] },
  entrenador: { para: 'Para clientes: lo que te manda tu entrenador.', puedes: ['Unirte con el código de tu entrenador', 'Usar el plan que te publica', 'Mandarle tu check-in y compartirle tu avance'] },
  sesiones: { para: 'Sesiones guiadas y checklists.', puedes: ['Checklists del día', 'Sesiones por categoría con ▶ Iniciar', 'Banco de ejercicios de rehabilitación por zona'] },
  editar: { para: 'Cambiar cómo es tu app.', puedes: ['🏋️ Rutina: tus días, fútbol y ejercicios', '☀️ Hábitos de la mañana y 🧘 Sesiones', '🧩 Pantallas: el orden del menú y qué tarjetas ves en Hoy'] },
  guia: { para: 'Esta guía: todo lo que tiene la app y cómo se conecta.', puedes: ['El mapa de las áreas y sus secciones', 'Diagramas de cómo se conecta todo y un día con la app', 'Qué hace cada sección, tus datos y quién usa la app'] },
  ajustes: { para: 'Tu cuenta y la app.', puedes: ['Perfil y desde cuándo cuentan tus semanas', 'Nube, copias de seguridad y volver a un día anterior', 'Avisos, sonido, diseño, color, foto de fondo y tamaño de letra', 'Empezar de cero'] },
};

// 🔗 Cómo se conecta todo: cada flujo es una fila de pasos [icono, título, detalle]
export const FLUJOS = [
  { titulo: '🏋️ Del gym a la comida y al mercado', pasos: [
    ['🏋️', 'Tu rutina y el fútbol', 'Qué día es pierna, torso, partido o descanso'],
    ['🥗', 'El plan de comida del día', 'Dieta elige el plan que toca ese día'],
    ['🛒', 'El mercado', 'Compras suma los planes de la semana'],
  ] },
  { titulo: '🚦 De cómo llegas a cómo entrenas', pasos: [
    ['😴', 'Antes de entrenar', 'Sueño, energía, si tomaste anoche y cuánto tiempo tienes'],
    ['🟢', 'La lectura del día', 'A full, normal o suave'],
    ['🎯', 'La meta de cada ejercicio', 'Subir, mantener o la versión corta'],
  ] },
  { titulo: '📈 De lo que anotas a cómo vas', pasos: [
    ['✍️', 'Lo que anotas', 'Mañana, metas, gym, comidas, sueño'],
    ['🏠', 'El puntaje de Hoy', 'Sobre 100, cada día'],
    ['📈', 'Progreso', 'Tendencias, revisión de la semana y qué te funciona'],
  ] },
  { titulo: '💰 De un gasto a tu plan de plata', pasos: [
    ['➕', 'Registrar', 'Cada gasto o ingreso, en el momento'],
    ['🎯', 'Presupuesto y mes', 'Cuánto llevas por categoría'],
    ['📅', 'Lo que viene', 'Los próximos 30 días y tu colchón'],
  ] },
];

// 📅 Un día con la app
export const DIA = [
  ['🌅', 'Al despertar', 'Primera hora: el checklist de la mañana, la espera antes del desayuno y tus 3 prioridades.', '#manana'],
  ['🏠', 'Durante el día', 'Hoy te muestra lo que toca a esta hora. Marca agua, pasos, comidas y gastos con el botón ＋.', '#hoy'],
  ['🏋️', 'En el gym', 'Responde «Antes de entrenar», sigue la meta de cada ejercicio y anota peso y reps: el descanso corre solo.', '#gym'],
  ['🌙', 'En la noche', 'El cierre de la noche en Hoy: lo de mañana listo y a la cama a tu hora.', '#hoy'],
  ['📆', 'El domingo', 'La revisión de la semana, el mercado del plan y cocinar las bases de la semana.', '#progreso'],
];

// ☁️ Tus datos
export const DATOS = [
  'Todo se guarda primero en tu equipo: la app funciona sin internet.',
  'Con la nube activa, se sincroniza solo entre tu celular y tu computador.',
  'Cada día queda una copia en el equipo (los últimos 7 días), con «Volver a esta» en Ajustes.',
  'La nube guarda historial y no deja borrar de golpe más de la mitad de tus datos.',
  'Cada persona ve solo lo suyo.',
  'Algunas cosas nunca salen de tu equipo: tus datos de 🆘 Emergencia y la clave de la IA.',
];

// 👥 Roles
export const ROLES = [
  ['🙋', 'Usuario', 'Usa la app para su propia vida: gym, comida, plata, estudio y hábitos.'],
  ['🧑‍💼', 'Entrenador', 'Tiene Panel y Clientes: arma la rutina y las comidas de cada cliente, con su marca.'],
  ['🧑‍🎓', 'Cliente', 'Solo lo del gym: Gym, Dieta, Suplementos, Progreso y Sesiones. En «Mi entrenador» se une con un código, usa el plan que le publican y manda su check-in.'],
  ['🛡️', 'Administrador', 'Decide qué secciones ve cada persona o cada rol.'],
];

// 💡 Para moverte rápido
export const ATAJOS = [
  ['🔎', 'Buscar', 'Encuentra cualquier sección, nota, recordatorio, ejercicio o gasto.'],
  ['＋', 'Anotar', 'El botón redondo de abajo: un gasto escrito de una («15.000 almuerzo»), un recordatorio o una tarea, agua, peso… sin buscar dónde.'],
  ['🏋️', 'Gym de hoy', 'El otro botón redondo, al lado del ＋, solo el día que toca entrenar. Cada ejercicio trae el peso de la última vez y una casilla por serie.'],
  ['☰', 'Menú por áreas', 'Las secciones están agrupadas; lo que más usas sube (⭐ arriba del menú, una vez al día) y lo que casi no usas se va a 💤 Poco usado.'],
  ['🧩', 'Organizar', 'En ✏️ Editar → Pantallas eliges el orden del menú y qué tarjetas ves en Hoy.'],
  ['📲', 'Instalarla', 'En el menú del navegador del celular elige «Instalar» o «Agregar a la pantalla de inicio»: queda como una app y funciona sin internet.'],
];
