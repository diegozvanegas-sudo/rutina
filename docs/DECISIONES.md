# Decisiones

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
- El círculo sigue marcando hecha de un toque. Pasar a Haciéndolo es un botón al abrir la tarea, para no cambiar ese toque.
- No se agregó «Esperando» ni «Algún día»: en el celular tres pestañas ya se parten en dos renglones.

## 2026-12-19 · Gym en Anotar rápido
- Solo el día que toca entrenar, en su propio botón redondo (🏋️), encima del ＋. No dentro de la hoja de Anotar: esa ya trae gasto, tarea, peso y comida. Un renglón por ejercicio (`press 80 10 10 9`). Lo que no coincide se queda en la caja.
- «Te quedaban» se elige una vez y vale para esas series. El peso, si no se escribe, es el de la última vez. Un peso chico se escribe con kg o ×.
- No arranca el reloj ni el descanso: es para anotar un entreno que ya pasó. La biserie y los segundos siguen en el día. No se pisa lo ya anotado.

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
