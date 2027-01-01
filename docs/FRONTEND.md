# Frontend de Rutina: datos comunes para las skills

Reglas de esta app para cualquier tarea de frontend. Las 15 skills de frontend son globales (`~/.claude/skills`), iguales para todos los
proyectos, y no conocen Rutina: lo propio de la app está aquí y manda sobre ellas. Si algo no coincide con el código, manda el código: corrígelo.

## Tecnologías
Vite 6 (PWA), React 19 + TypeScript, Material UI 9 + Emotion, Supabase por funciones RPC. Pruebas con `node --test` y Chrome sin ventana.
Nunca Tailwind ni shadcn. No agregar otra librería de interfaz, de formularios, de tablas ni de estado sin preguntar.

## Capas
| Capa | Dónde | Qué no hace |
|---|---|---|
| Pantalla | `src/react/pantallas/*.tsx` | No calcula ni llama a la nube |
| Piezas comunes | `src/react/ui/*.tsx` | No conocen una sección |
| Menú, barras, buscar, avisos | `src/react/armazon/` | — |
| Acciones | `src/vistas/*.js`, con `registrar({...})` | No pintan pantallas |
| Reglas | `src/<tema>.js`, con `tests/<tema>.test.mjs` | Sin DOM ni React |
| Estado | `src/estado.js` | — |
| Nube | `src/nube.js` | Delicado: no se cambia sin el sí de Diego |

Camino de un cambio: botón → `accion('nombre', datos)` → acción registrada → regla → `guardar()` → `usarEstado()` vuelve a pintar.

## Diseño
- Colores y medidas: `tokens` de `src/react/tema.ts` (🌙 Clásico `OSCURO`, 🔥 Noche `NOCHE` y claro `CLARO`; lo de Noche que no es color va en el CSS `NOCHE` de `estilosArmazon.ts`). Contraste vigilado por `tests/contraste.test.mjs`.
- Letra y esquinas: `fontSize: TAMANO.nota`, `borderRadius: ESQUINA.campo` (de `tema.ts`), no el número: lo cuida `tests/estilos-texto.test.mjs`. Mínimo 12 px.
- Espacios: 4, 6, 8, 10 y 14 px, los que ya usa la app. En 🔥 Noche se ajustan solos a 8, 16, 24… (`src/cuadricula.js`); con `calc()` o `var()` no.
- Barra pegada abajo en el celular: deja libres los botones redondos con `var(--redondos-der, 0px)` y `var(--redondos-izq, 0px)`.
- Estilos globales: `src/react/armazon/estilosArmazon.ts`.
- Piezas: `Campo`, `CampoSolo`, `CampoLargo`, `CampoLista` · `TarjetaPlegable` · `Desplegable` · `Textos` (TituloPantalla, Parrafo, Nota, Detalle) ·
  `Varios` (Opciones, PestanasConMas, Cifras, Avance, Marcable) · `Rapido` (Ajustar, Hora) · `Vacio` · `Graficos` · `Ordenable` · `Controles` (subir, bajar, duplicar, borrar).
- Avisos cortos: `toast(texto, deshacer)` de `src/ui.js`.

## Reglas fijas
- Celular (320 y 390 px) y PC. Botones de 40-44 px como mínimo.
- Texto del usuario: nunca se sale. En filas flex o grid, el hijo de texto lleva `minWidth: 0`.
- Textos en español, de tú y cortos. Listas de una fila con el detalle al tocar.
- Números escritos por la persona: `src/numeros.js`, nunca `Number(el.value)`.
- Agregar sin mover lo que ya funciona. No se cambian reglas de negocio desde una tarea de diseño.
- Publicar solo cuando Diego diga «sube».

## Comprobar
| Qué | Comando |
|---|---|
| Reglas | `npm test` |
| Tipos (no revisa `src/vistas/*.js`) | `npm run tipos` |
| Todas las pantallas en 3 tamaños | `npm run humo` (por partes a la vez: `TAMANOS=computador`, `celular` o `"celular chico"`) |
| Un recorrido | `node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/<x>.mjs <carpeta>` |
| Medir y fotografiar pantallas | `PANTALLAS=hoy,finanzas/registrar node .claude/skills/probar-rutina/scripts/probar.mjs tools/medir-pantallas.mjs <carpeta>` |
| Comparar antes y después | `node tools/comparar-pantallas.mjs <antes> <despues>` |
| Versión de publicar (CSP, peso) | `npm run build` y `npm run dist:revisar` |

El e2e completo lo corre GitHub al publicar. En el equipo, máximo 4 recorridos a la vez.
Medir: el antes y el después el mismo día (las pantallas muestran la fecha), en la carpeta temporal. Si son muchas, en 3 grupos con unos 3 segundos
de diferencia. Abre con datos de ejemplo; lo plegado no sale.

## Por tema
**Aspecto de una pantalla.** Un solo botón verde lleno por bloque. Lo de ahora arriba; lo secundario en `TarjetaPlegable` con `cerradaAlInicio` o `Desplegable`.
Un emoji por título, el mismo del menú. No cambiar el orden del menú ni de las pestañas: se ordenan por uso (`src/uso.js`, `src/orden.js`).

**Sistema de diseño.** Color nuevo: en `OSCURO` y, si es de texto o fondo, en `CLARO`, con su par en `tests/contraste.test.mjs`. Lo de todos los botones o campos va en
`components` de `tema.ts`. Una pieza entra a `ui/` si la usan dos pantallas. No tocar los colores de `ui/CarpetaVidrio.tsx`, las billeteras, el papel de los PDF ni las figuras de los cursos.

**Celular.** Probar en 320×640, 390×844 y 1280×950, con letra «Muy grande» y el modo una mano. Lo tapado se mide con `document.elementFromPoint`.
Lo fijo abajo suma `--abajo` y `env(safe-area-inset-bottom)`. Un `sticky` dentro de una `Card` necesita `overflow: visible`. Si se tocan los botones flotantes: `tests/e2e/flotante.mjs`.

**Recorridos.** Valores de siempre ya puestos y −/+ (`ui/Rapido.tsx`) antes que escribir. Lo que se puede revertir usa `toast` con Deshacer; `confirm`, solo lo que no tiene vuelta atrás.
Probar también con la cuenta vacía y con rol cliente.

**Código.** Al tocar una pantalla, cambiar `type Fin = any` por los tipos de `src/react/tipos.ts`. Mismo nombre no es lo mismo: hay varias `Fila` distintas.
Si cambió `src/vistas/*.js`, correr el e2e de la sección: los tipos no lo revisan.

**Tablas y listas.** Ya existen `TablaDatos` (`ui/Graficos.tsx`), `Cifras` y `ListaPares`. Lo que se toca es un `<button>`, no un `li` con `onClick`. Orden y filtro, en `src/<tema>.js`.

**Formularios.** Guardan solos con `data-cambio`; para agregar, `dePaso`. Sin etiqueta visible, `CampoSolo` con `aria-label`. `data-teclado` si el toque debe abrir el teclado.
Números con `leerMonto`, `leerEntero` o `leerDecimal`. No volver obligatorio un campo opcional sin preguntar.

**Movimiento.** De 120 a 250 ms, solo `transform` y `opacity`, con su `prefers-reduced-motion`. Usar `Collapse` o CSS.

**Velocidad.** Lo pesado con `import()`; lo cerrado no se pinta. Archivo de entrada: unos 697 KB (25 dic 2026). No diferir las acciones de `src/vistas/`: un botón sin su acción cargada no responde.

**Accesibilidad.** Los envoltorios de MUI y lo que está en un desplegable cerrado dan falsos positivos: confirmar cada hallazgo. Botón de solo icono: `aria-label` con acción y objeto («Borrar Avena»).

**Nube e IA.** La pantalla no llama a la nube; la IA, solo por `src/ia.ts`. Después de cada `await`, volver a mirar el estado. Servidor nuevo: en `CONECTA` de `vite.config.js`.
Parámetros nuevos en una RPC: el esquema se aplica antes de publicar. Pruebas: `tests/base-permisos.test.mjs`, `tests/partes.test.mjs`, `tests/combinar.test.mjs` y `tests/e2e/nube.mjs`.

**Estado.** De la cuenta, `e()`; del equipo, `localStorage` aparte; de la pantalla, `useState`. Lo diario en `dias[f]`, lo semanal en `semanas`. Campo nuevo: valor por defecto al leerlo
y vacío en `inicial()` y `nuevo()`. No renombrar claves guardadas sin migración. Pruebas: `tests/guardado.test.mjs` y `tests/e2e/guardado.mjs`.

**Seguridad.** HTML de notas por `limpiarHtml`; texto dentro de HTML propio por `esc`. Enlaces de la persona: solo `http` y `https`. La CSP se amplía con el dominio exacto.
Un cambio de permisos necesita el sí de Diego. Pruebas: `tests/permisos.test.mjs` y `tests/notas.test.mjs`.
