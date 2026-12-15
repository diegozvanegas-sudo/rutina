# Plan de mejora completa (desde 2026-12-15)

Acordado con Diego: 5 fases en automático; cada fase se publica sola si pasan `npm test`, `npm run humo` y el e2e de
GitHub. La nube (`src/nube.js`, `supabase/esquema.sql`) solo se revisa y se propone: se cambia con su sí.

## Fase 1 · Auditoría (2026-12-15) — hecha, sin cambiar código

Medido en la versión armada (sin nube), celular simulado: CPU 4× más lenta, red 4G (150 ms, 9 Mbps), datos de ejemplo.

| Qué | Medida |
|---|---|
| Abrir la app la primera vez (Hoy listo) | 3,6 s · primer dibujo 1,5 s · 1.006 KB de JS en 81 archivos |
| Abrir con caché (lo normal a diario) | 1,6-1,7 s · primer dibujo 0,9-1,0 s |
| Archivo de entrada | 878 KB (301 KB comprimido): 626 KB de código propio + 223 KB de Supabase |
| Cambiar de sección | 80-290 ms; **Progreso 670-690 ms** (la más lenta) |
| Guardar (datos de ejemplo, 58 KB) | 2 ms leer + escribir |
| Pantallas más largas en el celular | Gym 6,2 pantallas (169 botones) · Lugares 5,8 · Hoy 5 · Progreso 5 · Editar 3,2 (8 botones < 40 px) |
| Dependencias | 0 vulnerabilidades (`npm audit`); 11 con versión nueva, ninguna urgente |
| Claves | Ninguna clave privada en `dist/` ni en el repo. `.env.production` está en git (lo usa el build de GitHub) |

### Hallazgos

- **A1 · Rendimiento · P1 · verificado.** El archivo de entrada trae las acciones de *todas* las secciones (21 `vistas/*.js`
  importadas en `src/main.js`) y la lógica que usan (datos_finanzas 36 KB, figuras 26 KB, datos_iniciales 19 KB, banco 19 KB,
  extracto 13 KB…), aunque abras solo Hoy. Es el 87 % del JS que baja al abrir. Arreglo: cargar las acciones y datos de
  cada sección cuando se usan. Esfuerzo M-L, riesgo medio (una acción que no esté cargada no respondería): necesita una
  prueba que toque una acción de cada sección. Criterio: entrada < 450 KB y abrir con caché < 1,2 s en la misma medición.
- **A2 · Rendimiento · P2 · verificado.** Cambiar a 📈 Progreso tarda ~0,7 s (motor, predicciones, tablero y mapa calculados
  al pintar). Arreglo: medir qué tarjeta pesa y calcularla después del primer dibujo o guardarla. Criterio: < 300 ms.
- **A3 · Rendimiento · P2 · inferido.** Supabase (223 KB) se carga al abrir aunque la nube se usa a los 3 s. Bajarlo después del
  primer dibujo exige tocar `src/nube.js`: **requiere a Diego** (solo se propone).
- **A4 · Guardado · ya resuelto · verificado.** Cada guardado escribe todo el estado y su copia base en localStorage (límite
  ~5 MB). Con el ejemplo pesa 58 KB y tarda 2 ms. Ajustes ya muestra cuánto ocupa y avisa desde el 70 %
  (`espacio()` en src/copias-locales.js). Tus datos reales no los vi: mira Ajustes → Copia de seguridad.
- **A5 · Facilidad · P2 · verificado.** Gym (6,2 pantallas, 169 botones), Lugares (5,8), Hoy (5) y Progreso (5) son largas
  en el celular. Arreglo: plegar lo secundario y dejar arriba lo de ahora. Criterio: < 3,5 pantallas sin perder nada.
- **A6 · Facilidad · P3 · verificado.** Editar tiene 8 botones de menos de 40 px; Hoy, Gym y Mi vida 4 cada una.
- **A7 · Datos · P2 · requiere a Diego.** `.env.production` está en el repo. Debe tener solo `VITE_SUPABASE_URL` y
  `VITE_SUPABASE_ANON_KEY` (públicas por diseño: viajan dentro de la app). Si tuviera `DATABASE_URL` o una clave
  `service_role`, sería P0: rotarla en Supabase. No lo abrí (los .env no se leen).
- **A8 · Nube · bien.** Sube a los 3 s del último cambio, primero pregunta solo la versión, sube solo la diferencia, sube al
  salir de la app, revisa cada 20 s y tiene protección e historial. Nada urgente que proponer.

### Fortalezas
768 pruebas unitarias + e2e por sección en 4 máquinas; funciona sin internet; la nube combina cambios de dos equipos y no
deja borrar de más.

## Fase 2 · Carga y rendimiento (2026-12-15)

Perfil de CPU antes de tocar nada: nuestro código pesa < 20 ms por pantalla; el tiempo se iba en React/MUI pintando
elementos escondidos y en `TextareaAutosize` midiendo la página entera en cada repintado.

- **Tarjetas y desplegables pintan lo de adentro al abrirlos** (TarjetaPlegable y Desplegable, luego queda pintado).
  Progreso: 1.810 → 396 elementos; Gym: 1.207 → 538.
- **Campos de texto largos sin autoajuste** (`Campo.tsx`, alto fijo igual que antes): Gym perdía 118 ms por repintado.
- **Recordatorios:** «Sin empezar» y «En pausa» se abren solos si adentro está el que acabas de abrir o agregar (antes
  el SOAT nuevo quedaba escondido en una tarjeta cerrada).

| Medida (celular simulado) | Antes | Después |
|---|---|---|
| Cambiar a 📈 Progreso | 670-690 ms | **146 ms** |
| Cambiar a 🏋️ Gym | 170-260 ms | 70-160 ms |
| Abrir con caché | 1,3-1,7 s | 1,2-1,4 s |

No hecho y por qué: **A1** (partir el archivo de entrada) se deja: leerlo cuesta ~0,28 s de los 1,2 s y el riesgo de que una
acción no esté cargada es alto; el arranque sin caché (3,5 s) solo pasa después de cada versión nueva, porque la app
queda guardada en el equipo. **A3** (Supabase después del primer dibujo) toca `nube.js`: propuesta para Diego.

## Fase 3 · Guardado y nube (2026-12-15)

Revisado: `guardar()` escribe una vez (2 ms con 58 KB), la copia del día se hace una sola vez por día (IndexedDB, 7 días),
la nube sube a los 3 s, solo la diferencia, y al salir de la app. Ajustes ya avisa si el espacio se llena.

- **Arreglado (main.js, no la nube):** lo que escribías en un campo que se guarda solo (`data-cambio`) se guardaba al salir
  del campo; si cambiabas de app sin tocar afuera, el celular podía cerrar la app y perderlo. Ahora al salir de la app se
  guarda el campo activo, antes de que la nube suba lo pendiente. Prueba en tests/e2e/guardado.mjs.

**Propuestas para la nube (solo con el sí de Diego):**
- **N1 · cargar Supabase después del primer dibujo** (`nube.js` importaría `@supabase/supabase-js` con `import()`): 223 KB
  menos en el archivo de entrada, ~70 ms menos al abrir (estimado, no medido). Riesgo: bajo-medio (la primera
  sincronización arranca ~0,5 s después). Probar con tests/e2e/nube.mjs.
- **N1 descartada** (Diego dijo sí, pero al revisarla): con la nube puesta, tus datos se pintan solo cuando Supabase
  confirma la sesión (`esperarUsuario`); cargarlo después haría que tus datos aparezcan **más tarde**, no antes. Mejor no tocarla.
- Por revisar con Diego: si al abrir ves la app vacía un momento (es esa espera de la sesión), y que `.env.production`
  solo tenga las claves públicas VITE_ (A7).
- Nada más urgente: la protección, el historial y la combinación de cambios de dos equipos están bien.

## Fase 4 · Facilidad de uso (2026-12-15)

- **Tarjetas cerradas más bajas** en toda la app (74 → ~52 px; el botón del título sigue de 44 px).
- **📍 Lugares:** la lista muestra los primeros 15 y «Ver los N que faltan» (si el que abriste está más abajo, sale todo).
- **🏋️ Gym:** subir, bajar y plegar cada ejercicio pasan de 36 a 40 px.

| Pantallas de alto en el celular | Antes | Después |
|---|---|---|
| Lugares | 5,8 | 4,0 |
| Progreso | 5,0 | 4,6 |
| Gym | 6,2 | 6,1 (lo largo son los ejercicios del día; entrenando, el modo Entrenando muestra uno) |

No hecho: asas de arrastre de Editar (34 px de alto por la tabla) y enlaces dentro del texto (pueden ser chicos): P3.

## Fase 5 · Para tu vida (2026-12-15)

- **💸 Cuánto gastar hoy** (`src/gasto-hoy.js`, arriba de 💰 Plata del mes en Hoy): lo libre hasta el próximo pago
  (de 📅 Lo que viene) entre los días que faltan, con lo que ya gastaste hoy en el día a día y una barra. El cupo se calcula
  con el saldo de como empezó el día, para que cada gasto no lo baje dos veces. Sin saldo en las cuentas, pide ponerlo.
- **🎯 Metas grandes** (`src/metas-grandes.js`, tarjeta en 🌱 Mi vida y en Hoy): hasta 3 metas de meses con área, fecha,
  número de inicio y meta (opcional: avance y «a tiempo / atrasada» contra el tiempo que pasó) y **un paso por semana**.
  En Hoy se escribe y se marca el paso; el domingo también se elige el de la semana que viene. Las fichas de Fénix
  «Mis metas (12 pasos)» siguen igual: son para pensar la meta; esto es para avanzarla cada semana.
- **🔋 Listo para entrenar**: no es una tarjeta nueva. El puntaje 0-100 que ya existía (`disposicion` en entrenador.js:
  sueño, partido de ayer, molestias, carga del fútbol, partido hoy) ahora también cuenta el dolor 0-10 que anotas (al
  despertar: −10 con 3-4, −25 con 5, −35 con 6 o más; lo de ayer entrenando ≥5: −15) y el partido de mañana (−5, y si
  hoy toca pierna: «pierna liviana, sin llegar al fallo»). El número sale arriba a la derecha de «🧑‍🏫 Tu entrenador hoy».
- **🗓️ Mi día por horas** (`src/dia-horas.js`, `DiaHoras.tsx`, tarjeta de Hoy): el día en bloques (levantarte, comidas,
  trabajo profundo entre semana, gym o fútbol, estudio, cierre y cama) más los avisos y recordatorios con hora. Lo que la
  app sabe sale de ahí (la pastilla marca el despertar; el partido y la cama son las horas de sus avisos); lo demás tiene una
  hora de partida que mueves (−/＋ 15 min) o quitas del día (`config.dia`). Avisa si dos bloques se cruzan. Se ve lo de
  ahora y lo que sigue (4); «Todo mi día» muestra el resto.

### Fase 5: lo que falta saber de Diego
- Las horas de partida (desayuno 7:00, trabajo 8:00, almuerzo 12:30, gym 17:30, cena 19:30, estudio 20:30) son un
  supuesto: muévelas una vez a tus horas reales y quedan.
