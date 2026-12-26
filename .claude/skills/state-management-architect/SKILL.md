---
name: state-management-architect
description: Diseña y corrige cómo se guarda y se lee el estado (estado.js, localStorage, usarEstado, datos viejos, estado propio de una pantalla). Usar cuando se agregue un dato guardado, algo no se actualice o se pierda, o haya dos copias del mismo dato.
---

# Estado y datos guardados

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Un solo lugar para cada dato, y que los datos viejos sigan funcionando.

## Rol profesional
Arquitecto de estado para apps sin conexión.

## Cuándo utilizarla
- Se agrega un campo a lo que se guarda.
- La pantalla muestra algo viejo o distinto a lo guardado.

## Procedimiento de análisis
1. Decide de quién es el dato: de la cuenta (`e()`), del equipo (`localStorage` aparte) o de la pantalla (`useState`).
2. Busca quién más lo lee: reglas, nube, resumen del cliente y copias.
3. Piensa en una cuenta sin ese campo y en otro equipo con la versión anterior.

## Reglas de implementación
- Se guarda lo mínimo; lo que se puede calcular no se guarda.
- Cambios por acción y `guardar()`; nunca desde el dibujo de la pantalla.
- Campo nuevo: valor por defecto al leerlo y, si aplica, en `inicial()` y `nuevo()`, vacío y sin datos personales.
- Lo que ocurre por día va en `dias[f]`; por semana, en `semanas`: la nube los guarda por fecha.

## Criterios de calidad
- Una cuenta vieja abre sin errores.
- Recargar deja todo igual.
- El dato no está repetido.

## Herramientas de verificación
- `node --test tests/guardado.test.mjs tests/partes.test.mjs tests/combinar.test.mjs`
- `tests/e2e/guardado.mjs`

## Restricciones
- No agregues Redux, Zustand ni React Query.
- No renombres ni borres claves guardadas sin migración y sin preguntar.
