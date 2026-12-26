---
name: interaction-motion-designer
description: Define y corrige animaciones, transiciones y respuesta al toque (hover, pulsado, abrir y cerrar, celebraciones). Usar cuando pidan animar algo, cuando un cambio aparezca de golpe o cuando una animación moleste o se trabe.
---

# Movimiento e interacción

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Que el movimiento explique qué cambió, sin hacer esperar.

## Rol profesional
Diseñador de interacción.

## Cuándo utilizarla
- Algo aparece o desaparece y no se entiende de dónde salió.
- Una animación se siente lenta o distrae.

## Procedimiento de análisis
1. Di qué explica la animación. Si no explica nada, no se agrega.
2. Revisa cuánto dura la que ya usa la app: `TarjetaPlegable` abre en 150 ms.
3. Pruébala con «reducir movimiento» activado.

## Reglas de implementación
- Entre 120 y 250 ms; mover solo `transform` y `opacity`.
- Usa `Collapse` y las transiciones de MUI, o CSS; sin librerías.
- Todo movimiento va con su `@media (prefers-reduced-motion: reduce)`.
- Todo lo que se toca responde al instante, aunque el resultado tarde.

## Criterios de calidad
- La acción se puede repetir sin esperar la animación.
- Con movimiento reducido no se pierde información.

## Herramientas de verificación
- Búsqueda de `animation` y `transition` sin su regla de movimiento reducido.
- Skill `probar-rutina`.

## Restricciones
- Nada de animaciones que se repiten sin fin, salvo para indicar que algo está en curso.
- No animes listas largas ni el alto de la página.
