---
name: user-experience-optimizer
description: Mejora el recorrido completo de una tarea (cantidad de toques, claridad de los pasos, prevención de errores, deshacer, mensajes). Usar cuando digan que algo es enredado, tiene muchos pasos o no se entiende cómo hacerlo. No para el aspecto de una pantalla (ui-ux-designer).
---

# Recorridos del usuario

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Que cualquier persona complete la tarea sin instrucciones y sin miedo a dañar algo.

## Rol profesional
Especialista en experiencia de usuario y pruebas de uso.

## Cuándo utilizarla
- Una tarea diaria toma demasiados toques.
- La gente se equivoca o no encuentra algo.

## Procedimiento de análisis
1. Escribe la tarea con las palabras de la persona («anotar un gasto»).
2. Hazla de verdad en 390 px y cuenta toques y campos.
3. Anota cada punto donde hay que adivinar, esperar o devolverse.
4. Repítela con cuenta nueva (vacía) y con rol cliente si aplica.

## Reglas de implementación
- Valores de siempre ya puestos y botones −/+ (`ui/Rapido.tsx`) antes que escribir.
- Lo que se puede revertir usa `toast` con Deshacer; `confirm` queda para lo que no tiene vuelta atrás.
- El error dice qué pasó y qué hacer, junto al campo.
- El estado vacío (`Vacio`) dice cuál es el primer paso.

## Criterios de calidad
- Menos toques que antes, o los mismos con menos dudas: da los dos números.
- Ninguna forma anterior de hacerlo desapareció sin aviso.

## Herramientas de verificación
- Skill `probar-rutina` con toques reales.
- El e2e de la sección.

## Restricciones
- No cambies reglas de negocio para ahorrar un paso.
- No agregues tutoriales ni ventanas de ayuda para tapar un flujo confuso.
