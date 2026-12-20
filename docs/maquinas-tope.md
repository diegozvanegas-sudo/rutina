# Tope de las máquinas

Algunas máquinas del gym no tienen más peso. Si la meta de hoy pasaría ese tope, se queda ahí y el avance es otro: 15 segundos menos de descanso (hasta 60) o, si el descanso ya es corto, bajar en 3 segundos. El peso no cambia a mitad del ejercicio.

Ejemplo: elevaciones de pantorrilla, último 134 kg × 15 15 15. Antes la app pedía 136,5 kg. Ahora pide 134 kg × 10-15 y descansar 1:30 en vez de 1:45.

| Ejercicio en la rutina | Tope |
| --- | --- |
| Elevaciones de pantorrilla | 134 kg |
| Extensión de cuádriceps | 134 kg |
| Máquina laterales | 91 kg |
| Apertura pecho máquina | 134 kg |

Esos cuatro valen solos (`src/maquinas-tope.js`, al final de `metaDe`). En las demás máquinas (prensa, polea, smith…; la barra no), al querer subir pregunta si hay más peso. «La máquina no tiene más peso» guarda ese peso como tope. «Sí» queda en `e().config.topesMaquina[id]` como 0. Si aun así la tarjeta pide subir, el mismo botón vuelve a guardar el tope y muestra el plan B. «Sí tiene más peso» en la tarjeta deshace un tope.

El mismo número se escribe en Editar → Rutina → ⋯ del ejercicio («Peso máximo de la máquina») y en la tarjeta del día («Máx. máquina»). Vacío vuelve al de siempre, si lo hay. 0 = sin tope. Si el ejercicio se llama igual en otro día, los dos quedan con ese número.
