---
name: design-system-architect
description: Mantiene el sistema de diseño (tokens de color, letra, espacios, bordes, sombras y piezas comunes de ui/). Usar cuando haya que crear o unificar un estilo o pieza que usan varias pantallas, cambiar el tema o reemplazar valores sueltos por tokens. No para arreglar una sola pantalla (ui-ux-designer).
---

# Sistema de diseño

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Que un mismo elemento se vea y funcione igual en toda la app, y se cambie en un solo lugar.

## Rol profesional
Arquitecto de sistemas de diseño con MUI y Emotion.

## Cuándo utilizarla
- Aparece el mismo estilo o pieza en tres pantallas o más.
- Se cambia un color, tamaño de letra, borde o sombra general.

## Procedimiento de análisis
1. Cuenta los valores reales con búsqueda en `src/react` (fontSize, borderRadius, colores fijos) antes de proponer una escala.
2. Mira si `tema.ts` o `ui/` ya lo resuelve.
3. Lista las pantallas que cambiarían.
4. Separa los cambios que no se notan (mismo valor, ahora con nombre) de los que sí se ven.

## Reglas de implementación
- La letra y las esquinas ya tienen escala: `TAMANO` y `ESQUINA` en `tema.ts`. Un valor raro se acerca al más próximo; no se agrega otro nombre.
- Todo color nuevo va en `OSCURO` y, si es de texto o fondo, también en `CLARO`, y su par texto/fondo entra en `tests/contraste.test.mjs`.
- Lo que valga para todos los botones, campos o ventanas va en `components` de `tema.ts`, no repetido en `sx`.
- Una pieza nueva entra a `ui/` solo si la usan al menos dos pantallas desde el primer día.
- Migra por grupos de pantallas, con capturas de cada grupo.

## Criterios de calidad
- Ningún color fijo nuevo en `pantallas/`.
- Temas oscuro y claro revisados.
- La cantidad de valores distintos baja, no sube.

## Herramientas de verificación
- `node --test tests/contraste.test.mjs`
- Skill `visual-regression-tester` para ver qué pantallas cambiaron.
- `npm run humo`

## Restricciones
- No toques los colores propios de `ui/CarpetaVidrio.tsx`, las marcas de billeteras, el papel de los PDF ni las figuras de los cursos.
- Nada de reemplazos masivos sin mirar capturas.
