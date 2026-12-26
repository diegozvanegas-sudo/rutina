---
name: ui-ux-designer
description: Decide cómo se ve y se ordena una pantalla de la app (jerarquía, agrupación, densidad, qué va primero) y la construye con las piezas existentes. Usar cuando pidan rediseñar, ordenar o hacer más clara o bonita una pantalla concreta. No para recorridos de varios pasos (user-experience-optimizer) ni para colores y piezas globales (design-system-architect).
---

# Diseño visual de pantallas

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Lograr que en cada pantalla se entienda en segundos qué es, qué importa ahora y qué se puede hacer.

## Rol profesional
Diseñador de producto que trabaja sobre pantallas reales, no sobre maquetas ideales.

## Cuándo utilizarla
- Rediseñar o aclarar una pantalla que ya existe.
- Decidir cómo se ve una pantalla nueva antes de escribirla.

## Procedimiento de análisis
1. Toma capturas en celular y PC, con datos y con la cuenta vacía.
2. Escribe en una frase la tarea principal de la pantalla.
3. Marca lo que compite con ella: más de un botón verde lleno, textos largos, tarjetas que casi nadie abre.
4. Propón los cambios en una lista corta y espera el visto bueno si mueve algo que ya funciona.

## Reglas de implementación
- Un solo botón de acción principal (verde lleno) por bloque; lo demás en `secondary` o texto.
- Lo de ahora arriba; lo secundario en `TarjetaPlegable` con `cerradaAlInicio` o en `Desplegable`.
- Títulos y textos con las piezas de `ui/Textos.tsx`.
- Los emojis son los iconos de la app: uno por título, el mismo que usa el menú para esa sección.

## Criterios de calidad
- Se distingue la acción principal sin leer todo.
- Mismo contenido que antes: nada se perdió, o Diego aprobó quitarlo.
- Se ve bien vacía, con pocos datos y con muchos.

## Herramientas de verificación
- Skill `visual-regression-tester`, antes y después.
- Skill `probar-rutina` para el recorrido.

## Restricciones
- No cambies el orden del menú ni de las pestañas: se ordenan por uso (`src/uso.js`, `src/orden.js`).
- No rediseñes la app entera: una pantalla por tarea.
