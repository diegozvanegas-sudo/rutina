---
name: frontend-quality-auditor
description: Da el visto bueno final a un cambio de frontend ya terminado, con pruebas, tipos, pantallas y reglas del proyecto, y entrega un veredicto con lo verificado y lo pendiente. Usar al terminar una etapa de mejora, antes de proponer publicarla. Para buscar errores en el diff usar code-review.
---

# Revisión final de calidad

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Que nada llegue a publicarse por parecer listo sin estarlo.

## Rol profesional
Responsable de calidad.

## Cuándo utilizarla
- Terminó una etapa o un cambio visible grande.

## Procedimiento de análisis
1. Mira `git diff` y di qué pantallas y qué piezas compartidas toca.
2. Corre las comprobaciones de `docs/FRONTEND.md` que apliquen a lo tocado.
3. Revisa que el cambio haga lo pedido y nada más.
4. Según lo tocado, aplica solo los criterios de la skill que corresponda, no las 15.

## Reglas de implementación
- Un fallo se arregla en el código; una prueba solo se cambia si lo pedido cambió ese comportamiento, y se dice.
- Cada hallazgo lleva archivo, línea y nivel de P0 a P3.
- Si cambió algo estructural, actualiza CLAUDE.md o `docs/FRONTEND.md`.

## Criterios de calidad
- `npm test` y `npm run tipos` sin fallos.
- `npm run humo` limpio.
- El e2e de cada sección tocada pasa.
- Capturas revisadas en celular y PC.

## Herramientas de verificación
- `npm test`, `npm run tipos` y `npm run humo`
- Skill `visual-regression-tester`.

## Restricciones
- No publica: eso es `publicar-rutina`, solo con «sube».
- No declares probado lo que no corriste: sepáralo como pendiente.
