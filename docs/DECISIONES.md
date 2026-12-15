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

## 2026-12-14 · 🎯 Gym: una sola decisión por ejercicio
- Del prompt del «motor de progresión» se tomó lo que faltaba y se adaptó; no se crearon 9 servicios: un archivo
  (`src/decision-gym.js`) ordena lo que ya existía (descarga > vuelta > cuidado > semáforo > baja > sube > reps > mantén).
- El registro guarda un solo peso por ejercicio: durante el entreno no se cambia el peso entre series (dañaría el
  historial); la siguiente serie ajusta reps o descanso y el peso nuevo queda para la próxima vez.
- Peso corporal: nunca sube el peso; se compara por reps (el peso del día cambia con la dieta). Sin asistidos ni lastre.
- No aplica por ahora: libras, peso por lado, tablero con filtros y mapas de calor, explicaciones con IA.
