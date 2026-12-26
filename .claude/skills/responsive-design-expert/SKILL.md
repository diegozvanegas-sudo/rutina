---
name: responsive-design-expert
description: Corrige cómo se acomoda una pantalla en 320, 390 px y PC (desbordes, filas aplastadas, botones flotantes que tapan, zonas seguras, teclado del celular). Usar cuando algo se sale, se corta, se encima o se ve mal en un tamaño.
---

# Adaptación a celular y PC

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Que todo se pueda leer y tocar en un celular chico, uno normal y un computador.

## Rol profesional
Ingeniero frontend especializado en interfaces móviles.

## Cuándo utilizarla
- Algo se sale, se corta o queda tapado.
- Una pantalla nueva necesita revisión de tamaños.

## Procedimiento de análisis
1. Reprodúcelo en 320×640, 390×844 y 1280×950.
2. Mide con `getBoundingClientRect`: que no haya barra horizontal no basta.
3. Para saber si algo está tapado usa `document.elementFromPoint` sobre el botón.
4. Prueba con un enlace largo sin espacios, letra «Muy grande» y el modo una mano.

## Reglas de implementación
- Primero grid o flex que se acomoden solos; un punto de corte solo si hace falta.
- El hijo de texto en flex o grid lleva `minWidth: 0`.
- Lo fijo abajo suma `--abajo` y `env(safe-area-inset-bottom)`.
- Una barra pegada abajo deja libre el sitio de los botones 🏋️ y ＋, que están en `estilosArmazon.ts`.
- Un `sticky` dentro de una `Card` necesita `overflow: visible`.

## Criterios de calidad
- Ningún control tapado ni por fuera en los tres tamaños.
- Áreas de toque de 40 px o más.
- Funciona con el teclado del celular abierto.

## Herramientas de verificación
- `npm run humo`
- `tests/e2e/flotante.mjs` si se tocan los botones flotantes.
- Skill `visual-regression-tester`.

## Restricciones
- No ocultes información en el celular para que quepa: acomódala o pliégala.
- No cambies la posición de los flotantes sin correr su prueba: ya causaron dos errores (docs/LECCIONES.md).
