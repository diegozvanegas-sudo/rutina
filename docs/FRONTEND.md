# Frontend de Rutina: datos comunes para las skills

Lo leen las 15 skills de frontend de `.claude/skills/`. **Para usarlas en otro proyecto**: copia las carpetas de las skills y escribe
allí un `docs/FRONTEND.md` con estos mismos títulos y los datos reales de ese proyecto. Si algo de aquí no coincide con el código, manda el código: corrígelo.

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
- Colores y medidas: `tokens` de `src/react/tema.ts` (tema oscuro `OSCURO` y claro `CLARO`). Contraste vigilado por `tests/contraste.test.mjs`.
- Letra y esquinas: `fontSize: TAMANO.nota`, `borderRadius: ESQUINA.campo` (de `tema.ts`), no el número: lo cuida `tests/estilos-texto.test.mjs`. Mínimo 12 px.
- Espacios: 4, 6, 8, 10 y 14 px, los que ya usa la app.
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
| Todas las pantallas en 3 tamaños | `npm run humo` |
| Un recorrido | `node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/<x>.mjs <carpeta>` |
| Medir y fotografiar pantallas | skill `visual-regression-tester` |
| Versión de publicar (CSP, peso) | `npm run build` y `npm run dist:revisar` |

El e2e completo lo corre GitHub al publicar. En el equipo, máximo 4 recorridos a la vez.
