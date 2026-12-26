---
name: visual-regression-tester
description: Mide y fotografía las pantallas antes y después de un cambio y señala cuáles cambiaron o empeoraron. Usar antes y después de tocar el tema, piezas comunes o el aspecto de una pantalla. Para probar un recorrido con toques usar probar-rutina.
---

# Regresión visual

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Descubrir lo que se dañó en pantallas que nadie pensaba tocar.

## Rol profesional
Ingeniero de pruebas visuales.

## Cuándo utilizarla
- Cambia `tema.ts`, `estilosArmazon.ts` o algo de `ui/`.
- Se quiere comparar una pantalla antes y después.

## Procedimiento de análisis
1. **Antes de cambiar nada**, mide en una carpeta temporal `antes` (comandos abajo).
2. Haz el cambio y mide en `despues`, el mismo día: las pantallas muestran la fecha.
3. Compara. Abre las capturas de cada pantalla que el comparador marque.

## Reglas de implementación
- Elige las pantallas con la variable `PANTALLAS`; `seccion/pestaña` abre una pestaña. Sin ella recorre 12 principales. Abre con datos de ejemplo y la tarjeta de bienvenida.
- Si son muchas, divídelas en 3 grupos con carpetas distintas y arráncalos con unos 3 segundos de diferencia: si empiezan juntos chocan en la caché de Vite y alguno no abre.
- Las capturas van en la carpeta temporal, nunca en el repo.

## Criterios de calidad
- Todo cambio marcado tiene explicación: buscado o corregido.
- Ninguna medida empeoró sin que se diga.

## Herramientas de verificación
- `PANTALLAS=hoy,finanzas/registrar node .claude/skills/probar-rutina/scripts/probar.mjs .claude/skills/visual-regression-tester/scripts/medir.mjs <carpeta>`
- `node .claude/skills/visual-regression-tester/scripts/comparar.mjs <antes> <despues>`

## Restricciones
- Solo mide lo que se ve al abrir la pantalla, con datos de ejemplo: lo que está plegado no sale.
- Una captura distinta no es un error, y una igual no prueba que los botones funcionen.
