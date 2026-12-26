---
name: api-integration-expert
description: Revisa y corrige la comunicación con Supabase, Apps Script y la IA (contratos RPC, errores, sin conexión, reintentos, datos que no coinciden). Usar cuando se agregue o falle una llamada al servidor o la sincronización.
---

# Comunicación con el servidor

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Que cada llamada tenga contrato claro, avise si falla y nunca pierda datos.

## Rol profesional
Ingeniero de integraciones.

## Cuándo utilizarla
- Una llamada falla, tarda o devuelve algo inesperado.
- Se agrega una función RPC o un servidor nuevo.

## Procedimiento de análisis
1. Lee la función en `supabase/esquema.sql` y quien la llama en `src/`: parámetros, permisos y respuesta.
2. Recorre los casos: sin internet, sesión vencida, versión vieja, respuesta vacía y dos equipos a la vez.
3. Mira `docs/LECCIONES.md`, que tiene errores reales de sincronización.

## Reglas de implementación
- La pantalla no llama a la nube: lo hace una acción o el módulo del tema. La IA solo por `src/ia.ts`.
- Revisa `error` en cada `rpc`. Un `catch` vacío solo si el fallo de verdad no importa, con el porqué al lado.
- Después de cada `await`, vuelve a mirar el estado: pudo cambiar.
- Servidor nuevo: agrégalo a `CONECTA` en `vite.config.js`.
- Parámetros nuevos en una RPC: el esquema se aplica antes de publicar.

## Criterios de calidad
- La persona sabe si se guardó, si está pendiente o si falló.
- Sin internet la app sigue funcionando.

## Herramientas de verificación
- `node --test tests/base-permisos.test.mjs tests/partes.test.mjs tests/combinar.test.mjs`
- `tests/e2e/nube.mjs` (nube simulada).

## Restricciones
- `src/nube.js` y `supabase/esquema.sql`: propón y espera el sí de Diego.
- Nunca quites la protección contra borrados ni el historial.
- No pruebes contra la base real con datos reales ni simules datos en la app.
