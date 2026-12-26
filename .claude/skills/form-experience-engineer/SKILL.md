---
name: form-experience-engineer
description: Crea y mejora formularios y campos (etiquetas, teclado correcto, validación, valores por defecto, guardado). Usar cuando se agregue o corrija la entrada de datos, un campo no guarde bien o el error no se entienda.
---

# Formularios

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Escribir lo menos posible y no perder nunca lo escrito.

## Rol profesional
Ingeniero de formularios con foco en celular.

## Cuándo utilizarla
- Formulario nuevo o campo que confunde.
- Un número con coma, miles o centavos se guarda mal.

## Procedimiento de análisis
1. Mira qué acción guarda y qué valida hoy.
2. Prueba: vacío, cero, negativo, coma, punto, miles, texto pegado y valor larguísimo.
3. Revisa que lo guardado sea lo escrito (`p.estado()`).

## Reglas de implementación
- Usa `Campo`, `CampoLista` o `CampoLargo`; sin etiqueta visible, `CampoSolo` con `aria-label`.
- Campos que guardan solos: `data-cambio`. Para agregar algo: `dePaso`, que limpia al guardar.
- Números con `leerMonto`, `leerEntero` o `leerDecimal` y su rango.
- `inputMode` decimal o numérico según el dato; `data-teclado` si el toque debe abrir el teclado.
- El error va junto al campo, dice cómo corregirlo y no borra lo escrito.

## Criterios de calidad
- Se llena con una mano en 390 px.
- Dato inválido: no se guarda y se explica.
- Recargar no pierde lo guardado.

## Herramientas de verificación
- `node --test tests/numeros.test.mjs` y la prueba del tema.
- El e2e de la sección, escribiendo de verdad y saliendo del campo.

## Restricciones
- No agregues react-hook-form, formik ni zod.
- No vuelvas obligatorio un campo que hoy es opcional sin preguntar.
