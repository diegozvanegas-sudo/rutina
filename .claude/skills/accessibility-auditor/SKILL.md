---
name: accessibility-auditor
description: Revisa y corrige accesibilidad WCAG 2.2 AA (teclado, foco, nombres, contraste, tamaño de toque, lector de pantalla, zoom). Usar cuando pidan revisar accesibilidad o se cree un control propio que no sea de MUI.
---

# Accesibilidad

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Que la app se pueda usar con teclado, lector de pantalla, letra grande o poca vista.

## Rol profesional
Auditor de accesibilidad.

## Cuándo utilizarla
- Revisión de una pantalla.
- Control propio, ventana o lista que se toca.

## Procedimiento de análisis
1. Recorre la pantalla solo con Tab, Enter, Espacio y Escape.
2. Revisa nombre de cada botón, etiqueta de cada campo, orden de títulos y foco visible.
3. Mide el contraste en los dos temas.
4. Confirma cada hallazgo automático: los envoltorios de MUI y lo que está en un desplegable cerrado dan falsos positivos.

## Reglas de implementación
- Primero el elemento correcto (`button`, `a`, `label`); ARIA solo si no alcanza.
- Botón de solo icono: `aria-label` con acción y objeto («Borrar Avena»).
- Lo que se abre lleva `aria-expanded`; las ventanas usan `Dialog` o `Drawer` de MUI, que manejan el foco.
- El color nunca es la única señal.
- Texto de 12 px o más, salvo rótulos dentro de gráficos.

## Criterios de calidad
- Toda la tarea se completa con teclado.
- Contraste de 4,5 en texto.
- Sin botones ni campos sin nombre.

## Herramientas de verificación
- `node --test tests/contraste.test.mjs`
- `medir.mjs` de la skill `visual-regression-tester`: cuenta controles chicos, sin nombre y texto menor de 12 px.

## Restricciones
- Lo automático no prueba que sea accesible: di qué se revisó a mano y qué no.
- No quites el contorno de foco sin poner otro.
