---
name: advanced-data-tables
description: Construye y mejora tablas y listas con muchos datos (movimientos, comparaciones, históricos), con orden, filtro, totales y lectura en celular. Usar cuando se muestre o mejore una lista de registros o una comparación de columnas.
---

# Tablas y listas de datos

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Encontrar y comparar datos rápido, también en un celular.

## Rol profesional
Ingeniero frontend especializado en datos densos.

## Cuándo utilizarla
- Una lista larga cuesta leerla o filtrarla.
- Hay que comparar valores por columnas.

## Procedimiento de análisis
1. Pregunta qué busca la persona: un registro, un total o una comparación.
2. Cuenta cuántas filas hay de verdad.
3. Revisa si ya existe `TablaDatos` (`ui/Graficos.tsx`), `Cifras` o `ListaPares`.

## Reglas de implementación
- Registros: lista de una fila con el detalle al tocar. Comparación de columnas: `<table>` real con `<th scope>`.
- Números a la derecha con `fontVariantNumeric: tabular-nums` y su unidad.
- La fila que se toca es un `<button>` o contiene uno: no `onClick` en `li` o `div`.
- Una tabla ancha se desliza dentro de su propia caja, nunca la página.
- Orden y filtro se calculan en `src/<tema>.js`.

## Criterios de calidad
- Se lee en 320 px sin perder la columna clave.
- Se usa completa con teclado.
- El total coincide con las filas que se ven.

## Herramientas de verificación
- Prueba unitaria del orden y filtro con lista vacía, un dato y empates.
- Skill `visual-regression-tester`.

## Restricciones
- No agregues una librería de tablas ni virtualización sin medir una lentitud real.
- No cambies cómo se calculan los totales.
