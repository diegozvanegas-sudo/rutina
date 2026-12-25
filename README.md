# Rutina diaria

App web (PWA, funciona sin internet) para la rutina del día: hábitos de la mañana, metas, gym y sesiones guiadas.
Vite 6 + vite-plugin-pwa, React 19 + TypeScript y Material UI 9. Los datos viven en el equipo (localStorage) y, con cuenta, se
sincronizan con Supabase. La lógica sin pantalla está en `src/*.js` y las pantallas en `src/react/pantallas/`.

```
npm install
npm run dev       # http://localhost:5173 (con --host también se abre desde el celular en la misma red)
npm test          # pruebas de la lógica
npm run tipos     # revisa los tipos de TypeScript
npm run humo      # abre todas las pantallas en computador y celular
npm run build     # versión para publicar en dist/
```

## Pantallas
- **Hoy**: tablero con la mañana, las metas, el entrenamiento que toca (con calentamiento) y la semana. Los días de fútbol
  (mié y vie de noche, se cambian en Editar) muestran el partido: qué comer y cuándo, calentamiento fútbol y estirar después.
  Arriba va **Tu entrenador hoy** (`src/entrenador.js`): semáforo 🟢 sube · 🟡 mantén · 🔴 suave según el sueño, el partido de ayer,
  las molestias y la carga del fútbol (7 días contra el promedio de 28; sobre 1,3 avisa), lo único que mejorar hoy (lo más flojo de
  ayer) y las metas del próximo entreno.
- **Calendario**: mes gregoriano de lunes a domingo con los festivos de Colombia (Ley Emiliani, Pascua calculada), las fases reales
  de la luna con su hora, los equinoccios y solsticios, y el gym y el fútbol de cada día. Al tocar un día: luna (% iluminada), día del
  año, semana ISO y día juliano. Explica qué calendario rige el mundo y por qué el de 13 lunas de 28 días no sigue a la luna.
  Los cálculos (`src/calendario.js`, algoritmos de Meeus) van sin internet y `tests/calendario.test.mjs` los compara con los eclipses de 2026.
- **Progreso**: tablero con gráficos (7, 30 o 90 días): indicadores, constancia de 12 semanas, puntaje por día, peso con la meta,
  series del gym por semana, metas cumplidas, ingresos y gastos por mes y gasto por categoría. Incluye el **puntaje del día** (0–100:
  mañana, metas, gym si toca y dieta) y una **revisión semanal** automática con lo que mejoró y lo que falta.
- **Mañana**: checklist en orden con hora, espera pastilla → desayuno, colgarse 60 s, estiramiento guiado, gratitud, caminar 1 h y racha.
- **Metas**: agua, pasos, calorías y lectura, con historial de 7 y 30 días.
- **🎓 Estudiar**: 8 áreas con sus cursos (`src/cursos/index.js`); los que aún no tienen contenido salen como "Próximamente".
  "Hoy estudias…" arma el plan del día con tus minutos (`config.estudio.minutos`, 15 por defecto, se cambian aquí o en Ajustes):
  primero los repasos que tocan (~30 s por tarjeta) y luego tantas lecciones como quepan; si sobra poco tiempo, solo repaso.
  Cada lección (~10 min): idea, bloques, ejemplos, nota que matiza lo que se suele exagerar, **recordar sin mirar** (3-5 preguntas
  con la respuesta tapada), práctica, diario. Al terminarla, sus tarjetas entran al mazo y vuelven a 1, 3, 7, 16 y 35 días (fallar
  vuelve a empezar). Racha, cronómetro de estudio (suma a la meta de 📖 Lectura), proyecto final y fuentes por módulo.
  Lógica sin pantalla en `src/estudio.js`; progreso en `estudio` = `{ actual, cursos, tarjetas, dias }`. En Hoy, la tarjeta
  **🎓 Estudio de hoy** reemplaza a las de los libros. Áreas y cursos entran a los permisos de Administrar (`area` / `curso`).
  Cursos disponibles: **Aprender a aprender** (9 lecciones: recuperación activa, repaso espaciado, intercalado, elaboración,
  carga cognitiva, sueño y memoria), **Metacognición** (9 lecciones: calibración, ilusiones de saber, planear, vigilar, evaluar,
  errores, frenar el piloto automático y rutina semanal), **Toma de decisiones** (9 lecciones: decisión vs. resultado, marco y
  opciones, criterios con pesos, probabilidades y tasa base, valor esperado y riesgo, reversible o no, emociones, intuición,
  decidir en grupo y diario de decisiones), **Hábitos, productividad y organización personal** (9 lecciones: qué es un hábito,
  cuánto tarda, señales y planes si-entonces, empezar pequeño y el entorno, romper malos hábitos, registro y recompensas,
  metas y prioridades, trabajo profundo y sistema semanal), **Ciencia de la procrastinación** (9 lecciones: no es pereza, emociones,
  ecuación de la motivación y yo del futuro, tareas que repelen, perfeccionismo y autosabotaje, plazos, empezar sin ganas,
  autocompasión y plan con cuándo pedir ayuda), **Comunicación y oratoria** (4 módulos, 12 lecciones: idea principal, estructura,
  palabras simples e historias, escuchar, lo no verbal sin mitos, conversaciones difíciles, persuasión, influencia, cambiar
  opiniones, miedo escénico, preparar y ensayar, y voz, pausas y preguntas), **Inteligencia emocional** (9 lecciones: qué es y
  qué no, para qué sirven las emociones, nombrarlas, regulación, rabia y rumiación, cuerpo y escritura, empatía y compasión,
  contagio y buenas noticias, trabajo, familia y cuándo pedir ayuda), **Educación financiera** (4 módulos, 12 lecciones, para
  Colombia: presupuesto, fondo de emergencia, inflación e interés compuesto, deudas y usura, salir de deudas, centrales de
  riesgo, riesgo y diversificación, fondos indexados, estafas, pensión y cesantías, renta y vivienda, plata y bienestar), **Sesgos cognitivos** (9 lecciones: heurísticas, disponibilidad y representatividad, anclaje, confirmación, razonamiento motivado y punto ciego, juzgar a otros, memoria y supervivencia, azar y rachas, y cómo reducir sesgos), **Neuroplasticidad** (9 lecciones: qué es, el cerebro adulto que cambia, neuronas nuevas en debate, práctica deliberada, ejercicio, sueño, periodos sensibles, recuperación de lesiones y mitos del entrenamiento cerebral), **Neurociencia del desarrollo** (9 lecciones: antes de nacer, conexiones y poda, apego y estrés temprano, lenguaje, autocontrol, pantallas y juego, cerebro adolescente, sueño y sustancias, y envejecimiento), **Epigenética** (9 lecciones: genes y su uso, metilación e histonas, gemelos, nutrición y hambruna, estrés y cuidado, relojes epigenéticos, herencia entre generaciones, medicina y mitos), **Geopolítica** (4 módulos, 12 lecciones: qué es, escuelas, poder, energía y minerales, comercio y sanciones, clima y migración, EE. UU. y China, Ucrania, ONU y cortes, Colombia en el mapa, América Latina y cómo leer las noticias), **Gnosticismo** (9 lecciones: qué fue, Nag Hammadi, sus críticos, el mito del demiurgo, escuelas, evangelios de Tomás, María y Judas, maniqueos y cátaros, gnosis moderna y en Colombia, y el canon sin mitos), **Hermetismo** (9 lecciones: Hermes Trismegisto, el Corpus Hermeticum, la datación de Casaubon, microcosmos, Tabla Esmeralda, hermetismo técnico, Renacimiento, ciencia moderna y El Kybalión), **Numerología** (9 lecciones: Pitágoras, gematría, números de suerte, numerología moderna, efecto Forer, coincidencias, lotería, cómo influyen los números y la belleza real de las matemáticas), **Geometría sagrada** (9 lecciones: proporción áurea, Fibonacci en la naturaleza, sólidos platónicos, pirámides y Partenón, la proporción más bella, flor de la vida, catedrales, mosaicos islámicos y diseño moderno), **Masonería** (9 lecciones: de los canteros a las logias, 1717, leyendas de origen, grados y símbolos, ramas e ideales, la Iglesia, independencias, Colombia en el siglo XIX y teorías de conspiración), **Ciencias ocultas** (9 lecciones: historia de la astrología, sus pruebas, la precesión, qué buscaba la alquimia, de la alquimia a la química, la transmutación nuclear, magia y caza de brujas, ocultismo moderno y el negocio del tarot y los amarres), **Inglés: camino a B2** (4 módulos, 12 lecciones: qué es B2, entrada, salida, palabras que más rinden, frases hechas, tarjetas y errores típicos, sonidos que se unen, sombra, pronunciación, gramática B2, fluidez y escribir y medir; cada lección trae frases que la app lee en voz alta con 🔊, 🐢 y modo sombra), **Retrato realista a lápiz** (área 🎨 Arte y dibujo; 4 módulos, 12 lecciones: por qué dibujamos símbolos, medir con el lápiz, materiales, el método de Loomis, proporciones del rostro, la cabeza girada, ojo, nariz y boca, orejas, pelo y cuello, la luz y los valores, bordes y el proceso completo con práctica deliberada; es el primer curso con figuras: las lecciones pueden traer `figuras` [{ titulo, vista, svg }] que Estudiar dibuja sobre papel). Formato en `src/cursos/aprender-a-aprender.js`, validado por
  `tests/cursos.test.mjs`. Para sumar el siguiente: `/agregar-curso` (`.claude/skills/agregar-curso/SKILL.md`), un curso por sesión.
- **📚 Libros** (un área de Estudiar; `#libros` y `#libros/<id>` siguen funcionando): libros y cursos convertidos desde PDF, una lectura por día (si se salta una, al otro día sigue donde quedó):
  contenido completo, fórmulas, notas que matizan datos dudosos, afirmación, práctica del día, diario y racha.
  "Preguntar": buscador sobre todo el libro y consejos por situación (cuerpo, mente, espíritu, metas, relaciones).
  Conceptos clave (leyes, principios), rutina diaria, herramientas (diario, fichas paso a paso, perfil) y sesiones guiadas.
  Funciona sin internet. Libros: **Seminario Fénix** (Brian Tracy, 27 lecturas) y **Crecimiento personal** (10 lecturas:
  4 zonas del crecimiento, del sueño a la acción diaria, 20 activos, 9 disparadores para vender y 16 pasatiempos), con la
  evaluación "¿En qué zona estás?" (guarda la evolución), fichas de embudo de metas, retos, activos, publicaciones y pasatiempos.

### Agregar un libro desde un PDF
Pásale el PDF a Claude Code con `/agregar-libro` (`.claude/skills/agregar-libro/SKILL.md`): lo lee completo, escribe
`src/libros/<id>.js` con el formato de `src/libros/fenix.js`, lo registra en `src/libros/index.js` y comprueba con
`npm test` (`tests/libros.test.mjs` valida el formato de todos los libros). Después la app lo consulta sola, sin Claude.
- **Dieta**: plan del día según el gym y el fútbol (entreno inferior, superior, fútbol o descanso), comidas que se marcan y suman a las calorías,
  planes y alimentos editables, peso corporal con promedio de 7 días y recálculo de los planes por peso (proteína y carbos).
  Proteína de la semana: días que llegaste al 90 % de la del plan y el promedio en gramos.
- **Gym**: semana actual primero (semana 1 = lunes 12 oct 2026), semanas pasadas en el selector. Contador de series, colores
  (amarillo faltan · verde completo · azul SUBE PESO), último registro, peso sugerido, descanso automático, notas y resumen por músculo.
  El resumen del día se copia como texto o se comparte como imagen (PNG, para WhatsApp).
  **Biseries** (`ej.biserie`: va con el ejercicio siguiente del día): una tarjeta con A1 y A2, cada uno con su peso, y "＋ Ronda"
  que anota los dos (en la fila pendiente de cada uno: top, back-off…) y arranca un solo descanso. Un nombre "A / b" se separa
  en dos con un botón (lo anotado queda en el primero); dos ejercicios cualquiera se juntan en Editar.
  Cada ejercicio muestra la **meta de la sesión** (doble progresión) y pregunta cuántas reps quedaban en reserva (RIR 0-4+).
  Las series que se salen del esquema (muy pocas o más del doble de reps, o un peso que salta más de 40 %) salen con ⚠️ y se
  pueden marcar como incompletas (`incompletas`, no cuentan en la fuerza) o como bien anotadas (`revisadas`).
  La tarjeta de Fuerza suma la fuerza relativa (1RM / peso corporal), "¿Qué te hace rendir?" (cada sesión contra su propia
  tendencia, cruzada con sueño, calidad, partido del día antes y proteína) y el gráfico de un ejercicio. En el Calendario,
  los días de gym hechos, faltados y por hacer, con la racha.
- **Semana**: lun empuje, mar tirón, mié pierna A, vie torso A, sáb pierna B. Las dos piernas son la de Cbum: extensión, patrón de
  sentadilla, curl femoral sentado, peso muerto rodilla extendida, aductores, hip thrust (opcional) y pantorrilla, 2-3 series cada uno.
- **Sesiones**: calentamientos por día (y de fútbol), saltar lazo, prevención fútbol, estiramientos, fortalecimiento de rodilla y mente (respiración 4-4-8, relajación progresiva, visualización), en modo guiado.
  Cada ejercicio muestra cómo se hace con una figura animada (`src/figuras.js`, sin internet) y un botón para ver videos en YouTube;
  la respiración guía el ritmo 4-4-8 con un círculo y la relajación resalta la parte del cuerpo que se tensa.
  Mente incluye "Me hablo bien" (diálogo interno positivo).
- **Finanzas**: registrar gastos, ingresos y ahorro (con método de pago: efectivo, débito, crédito, Nequi, Daviplata, transferencia),
  resumen del mes (tasa de ahorro, regla 50/30/20, por categoría y método, proyección), presupuesto por categoría, pagos fijos,
  metas de ahorro con fondo de emergencia (6 meses de gastos) y deudas (meses para pagar, estrategia avalancha).
- **Recordatorios**: mantenimiento de la moto por km o por meses (lo que pase primero) con odómetro y fecha estimada,
  plantillas con buscador (hipoteca, aceite, SOAT, cadena, llantas…) y los pagos fijos y cuotas de Finanzas, que aparecen solos. Cada tarjeta dice cuánto falta, se marca con un toque (con deshacer) y se edita en la misma tarjeta. Lo que aún no empieza lleva la fecha en "Empieza el" y no pide nada hasta 14 días antes.
- **📈 Mejorar un poco cada día** (`src/mejora.js`, `src/vistas/mejora.js`): en Progreso, "¿Voy mejor que hace un mes?" (7 días frente a las 4 semanas anteriores), revisión del domingo con lo que mejoró, lo que bajó y una pregunta, y "Qué te funciona" (relaciones en tus datos, con mínimo 5 días por lado). En Hoy, 🧪 experimento de 7 días. En el curso de inglés, horas hacia la meta y prueba mensual.
- **Hábitos flexibles**: días por hábito, versión mínima para un mal día y racha de "nunca falles dos veces". **Recordatorios**: también por día fijo del mes.
- **Sincronización** (`src/combinar.js`): si dos equipos cambian datos, se combinan comparando con la última copia sincronizada; solo gana el último guardado cuando los dos cambiaron lo mismo. Antes de combinar queda una copia en `<clave>:antes` del navegador.
- **🖼️ Imagen de la rutina semanal** (`src/imagen-rutina.js`, botón en Gym → Resumen): PNG con cada día, ejercicios, series, meta de la próxima sesión, calentamiento, cardio, fútbol, descanso, core y series por músculo.
- **🗺️ Lugares** (`src/vistas/lugares.js`, lógica en `src/lugares.js`, datos en `lugares.lista`): mapas SVG propios, sin internet ni librerías, en niveles: 🌍 Mundo › 🇨🇴 Colombia (33 departamentos) o 🇧🇷 Brasil (27 estados) ›
  🌄 Antioquia (125 municipios en 9 subregiones). Al tocar una pieza con mapa propio se entra a ese mapa, y las migas sirven para volver; las demás se marcan enteras. Los niveles de arriba toman el estado de abajo.
  Cada pieza se pinta según lo recorrido; encima van los puntos ● visitado y ☆ por visitar. Zoom con dedos, rueda y botones, y un botón por grupo. Cada lugar guarda sus visitas (fecha, con quién, calificación, nota, gasto,
  que puede ir a Finanzas como ocio, y un enlace a sus fotos) o sus datos de "quiero ir". Trae 66 lugares iniciales para marcar, números, avance por grupo, lista con filtros, línea de tiempo y 🎲 Sorpréndeme.
  Las coordenadas y horas de la lista inicial son aproximadas. **Fotos:** no se guardan en la app; cada visita lleva un enlace, por ejemplo a una carpeta de Drive.
  - **Agregar un mapa:** escribir su configuración en `scripts/mapas/<id>.mjs`, correr `node scripts/convertir-mapa.mjs scripts/mapas/<id>.mjs <archivo .shp o .geojson>` (simplifica con mapshaper
    y avisa si pasa de 300 KB) y sumarlo a `src/mapas/index.js`. El archivo de origen no se guarda en el repo. Fuentes usadas: `MGN2023_MPIO_POLITICO.zip` del DANE (Antioquia y Colombia),
    `BR_UF_2024.zip` del IBGE (Brasil) y `ne_50m_admin_0_countries.geojson` de Natural Earth (mundo).
- **Editar**: rutina (días, ejercicios, series × reps, descansos, nota), hábitos de la mañana y sesiones: agregar, cambiar, duplicar (⧉),
  reordenar (↑ ↓) y borrar. Un ejercicio se puede mover a otro día y sus registros se van con él. Cada día elige su calentamiento
  (cualquier sesión de tipo calentamiento), las sesiones que van junto a él y el plan de comida; también se eligen las sesiones del
  partido y de los días de descanso. Pestaña **Pantallas**: orden y qué se ve del menú, de las tarjetas de Hoy y de las metas
  (las metas escondidas no cuentan en el puntaje). El menú también se organiza desde la misma barra: **✋ Organizar menú** (arrastrar y esconder),
  plegar a solo íconos, cambiar el ancho arrastrando el borde, cambiar de lado y plegar el resumen. Categorías, pagos fijos, metas y deudas de Finanzas y los alimentos también se reordenan.
  En las sesiones, cada ejercicio puede llevar figura animada, foto propia (se reduce a 480 px) y enlace de video.
- **Ajustes**: perfil (nombre del saludo y lunes de la semana 1 del gym), nube, Google Sheets, metas, espera de la pastilla, sonido, exportar/importar JSON y CSV.
- **🛡️ Administrar** (solo el admin, con nube): usuarios de Rutina (correo, rol, última entrada y excepciones), permisos por rol
  (qué secciones, áreas de Estudiar y cursos ve cada uno), roles (crear, renombrar, borrar; admin y estudiante no se borran) y "Ver como" un rol o un usuario.
  Solo esconde partes de la app: el admin nunca ve los datos de los demás. Regla del usuario > regla del rol > visible; Hoy y
  Ajustes siempre se ven; las tarjetas de Hoy de una sección escondida tampoco salen (`SECCION_TARJETA` en `src/orden.js`).
  Lógica en `src/permisos.js` (catálogo genérico tipo + id, para sumar áreas y cursos); las reglas vienen de
  `rutina_mis_permisos()` y se guardan en el celular (`rutina_permisos:<usuario>`) para entrar sin internet. Sin nube, o sin el
  esquema nuevo aplicado, no hay restricciones. En `npm run dev`, `rutinaPrueba.permisos({...})` y `rutinaPrueba.admin({...})`
  en la consola permiten probarlo sin Supabase.

Menú lateral a la derecha: en el celular se abre con ☰; en el computador (≥ 900 px) queda fijo, con un resumen del día y el estado de la nube.

## Datos (src/estado.js)
Un objeto por usuario guardado en `localStorage` (`rutina_v1:<id del usuario>`; sin nube configurada, `rutina_v1`). Mientras no se sabe
quién entra no se escribe nada. Los datos de antes (`rutina_v1`) pasan solos al usuario que los sincronizaba. Un usuario nuevo ve una
bienvenida en Hoy: empezar con el ejemplo o vacío (sin hábitos, rutina ni fútbol). Orden y visibilidad en `config.orden` / `config.ocultos`
(`src/orden.js`). Contiene: `config`, `habitos`, `rutina` (días → ejercicios → filas Top/Back-off/Series),
`sesiones`, `dias` (por fecha: hábitos con hora, metas, cronómetros) y `semanas` (por número: peso, unidad y reps **como texto** de cada fila).

## Nube (Supabase)
Esquema `rutina` dentro del proyecto de Supabase de microrrutas (no ocupa otro proyecto del plan gratis).
- `supabase/esquema.sql`: tabla `rutina.estado` (un documento por usuario) y las funciones `public.rutina_leer()` / `public.rutina_guardar()`.
  El esquema no se expone a la API: solo se entra por esas funciones y cada usuario ve lo suyo.
- `npm run db:esquema` lo crea o actualiza (usa `DATABASE_URL` del `.env` de microrutas si esta carpeta no tiene uno).
- `.env.local` (no se sube a git): `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, los mismos de microrrutas.
- En la app: Ajustes > Guardar en la nube, con el usuario de microrrutas. El celular sigue siendo lo principal;
  los cambios se suben a los 3 segundos y al abrir la app se baja lo más reciente. Si cambiaron los dos lados, pregunta cuál dejar.

## Google Sheets
`apps_script/Codigo.gs` escribe en la hoja "Rutina Gym":
- Gym → pestaña "Rutina 2.0", columna "Sem N" de la fila 4 (peso y reps, reps como texto "10 · 9 · 8").
  Las filas se ubican por orden dentro de cada bloque (DÍA 1 … DÍA 5, CORE): si cambias el orden o agregas ejercicios en la app,
  hazlo también en la hoja (el mensaje de respuesta avisa si el número de filas no coincide).
- Días → pestaña "Diario App" (se crea sola), una fila por fecha.

Instalación (una vez):
1. Abre la hoja > Extensiones > Apps Script, pega `Codigo.gs` y cambia `CLAVE` por una clave tuya.
2. Implementar > Nueva implementación > tipo "Aplicación web" > Ejecutar como: yo · Quién tiene acceso: cualquier usuario > Implementar y autorizar.
3. Copia la URL que termina en `/exec` y pégala en la app (Ajustes > Google Sheets) junto con la misma clave.
4. "Enviar semana actual" para probar. Después se envía sola un minuto después de cada cambio.

## Google Drive (🖼️ Imágenes)
`apps_script/Imagenes.gs` guarda las imágenes de la sección 🖼️ Imágenes en tu Drive, en la carpeta «Rutina · Imágenes»
(se crea sola, una subcarpeta por álbum; los archivos quedan privados). La app reduce cada imagen (máx. 2048 px), la guarda
también en el equipo (IndexedDB) para verla sin señal, y la sube; en otro equipo la baja de Drive la primera vez que se mira.
1. script.google.com > Nuevo proyecto > pega `Imagenes.gs` y cambia `CLAVE`.
2. Implementar > Nueva implementación > Aplicación web > Ejecutar como: yo · Acceso: cualquier usuario > Implementar y autorizar.
3. En la app: Ajustes > 🖼️ Google Drive, la URL `/exec` y la clave > Probar conexión.

## Publicación
- GitHub: `github.com/diegozvanegas-sudo/rutina`. El repositorio es público: no se sube nada personal.
  Para subir cambios: `Subir_a_GitHub.bat` (corre las pruebas, pregunta antes y no incluye archivos nuevos sueltos).
- Cada subida a `main` corre las pruebas y publica en GitHub Pages: https://diegozvanegas-sudo.github.io/rutina/
  (activar una vez: Settings → Pages → Source: "GitHub Actions").
- `.env.production` lleva la URL y la llave pública de Supabase (van dentro de la página de todas formas).
