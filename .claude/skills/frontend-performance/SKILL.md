---
name: frontend-performance
description: Mide y mejora la velocidad (arranque, cambio de pantalla, repintados, peso de archivos, carga diferida, imágenes). Usar cuando algo se sienta lento, crezca el archivo de entrada o antes de sumar una dependencia pesada.
---

# Rendimiento

Antes de empezar lee `docs/FRONTEND.md`: tecnologías, capas, piezas y comandos del proyecto. Si no existe, créalo leyendo el código.

## Objetivo
Arranque y cambios de pantalla rápidos en un celular modesto.

## Rol profesional
Ingeniero de rendimiento web.

## Cuándo utilizarla
- Una pantalla tarda o se traba.
- El peso de la app subió.

## Procedimiento de análisis
1. Mide antes de tocar: `npm run build`, tamaños de `dist/assets` y tiempo de la pantalla con CPU 4× más lenta.
2. Lee las medidas anteriores en `docs/PLAN-MEJORA.md` y `docs/optimization/`.
3. Busca la causa en un perfil; no la supongas.

## Reglas de implementación
- Pantallas y contenido pesado con `import()`; mapas, PDF, cursos y libros ya van aparte.
- Lo cerrado no se pinta: `TarjetaPlegable` y `Desplegable` ya lo hacen.
- `usarEstado()` repinta con cada cambio. Usa `useMemo` solo en un cálculo que el perfil muestre caro.
- Imágenes con `loading="lazy"` y tamaño reservado.

## Criterios de calidad
- Da el antes y el después con la misma medición.
- El archivo de entrada no crece sin explicación (referencia del 24 dic: unos 690 KB).

## Herramientas de verificación
- `npm run build` y `npm run dist:revisar`
- Recorrido de la pantalla afectada.

## Restricciones
- No difieras las acciones de `src/vistas/` a la ligera: un botón sin su acción cargada no responde (hallazgo A1).
- No optimices algo que nadie nota.
