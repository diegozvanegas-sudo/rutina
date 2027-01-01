// 🎨 Cómo se ve la app en este equipo (no viaja a la nube: al sol el celular puede ir claro y el computador oscuro):
//   tema: 'noche' (foto, vidrio y luz cálida; el de inicio desde 2026-12-31) · 'clasico' (el oscuro de antes, sin foto) ·
//     'claro' · 'sistema' (claro o noche, según el equipo). 'oscuro' es como se guardaba antes: hoy abre 'noche'
//   color y foto: el color de lo que resalta y si va la foto de fondo. Solo cuentan en 🔥 Noche
//   letra: 1 (normal) · 1.12 (grande) · 1.25 (muy grande); agranda toda la app, como el zoom del navegador
// El tema se elige al abrir la app (react/tema.ts lee temaActual() una vez): cambiarlo recarga la página
const CLAVE = 'rutina_apariencia';
export const TEMAS = [['noche', '🔥 Noche'], ['clasico', '🌙 Clásico'], ['claro', '☀️ Claro'], ['sistema', '📱 Como el equipo']];
// El color que resalta en 🔥 Noche: brand (letras y botones), brandInk (texto sobre el botón), brandSoft (fondo suave) y
// brandClaro. Naranja no trae nada: es el de la paleta NOCHE de react/tema.ts. Que se lean lo cuida tests/contraste.test.mjs
export const COLORES = [
  ['naranja', '🟠 Naranja', {}],
  ['verde', '🟢 Verde', { brand: '#6fe0a0', brandInk: '#04240f', brandSoft: '#143d26', brandClaro: '#b9f5d0' }],
  ['azul', '🔵 Azul', { brand: '#8ac6ff', brandInk: '#04192e', brandSoft: '#16344f', brandClaro: '#cbe6ff' }],
  ['morado', '🟣 Morado', { brand: '#cbb0ff', brandInk: '#1c0b3d', brandSoft: '#382758', brandClaro: '#e6d9ff' }],
  ['rosa', '🌸 Rosa', { brand: '#ffa6c9', brandInk: '#380a1e', brandSoft: '#54203a', brandClaro: '#ffd6e6' }],
];
export const LETRAS = [[1, 'Normal'], [1.12, 'Grande'], [1.25, 'Muy grande']];

export function leerApariencia() {
  let a = {};
  try { a = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (err) { a = {}; }
  const tema = TEMAS.some(([k]) => k === a.tema) ? a.tema : 'noche';
  const letra = LETRAS.some(([k]) => k === a.letra) ? a.letra : 1;
  const color = COLORES.some(([k]) => k === a.color) ? a.color : 'naranja';
  return { tema, letra, color, foto: a.foto !== false };
}
function escribir(a) { try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch (err) {} }

const sistemaClaro = () => { try { return window.matchMedia('(prefers-color-scheme: light)').matches; } catch (err) { return false; } };
/** Con qué diseño abre esta vez: 'noche', 'clasico' o 'claro' (lo lee react/tema.ts al cargar; index.html repite la cuenta) */
export function temaActual() {
  const { tema } = leerApariencia();
  return tema === 'sistema' ? (sistemaClaro() ? 'claro' : 'noche') : tema;
}
export function aplicarLetra() {
  const { letra } = leerApariencia();
  document.documentElement.style.zoom = letra === 1 ? '' : String(letra);
}
/** Cambia el tema: si cambia lo que se ve, recarga (los colores se fijan al abrir) */
export function ponerTema(tema) {
  const antes = temaActual();
  escribir({ ...leerApariencia(), tema });
  if (temaActual() !== antes) location.reload();
}
/** El color que resalta y la foto de fondo de 🔥 Noche: también se fijan al abrir, así que recargan si se ve el cambio */
function ponerDeNoche(cambio) {
  const antes = leerApariencia(), ahora = { ...antes, ...cambio };
  escribir(ahora);
  if (temaActual() === 'noche' && (ahora.color !== antes.color || ahora.foto !== antes.foto)) location.reload();
}
export function ponerColor(color) { if (COLORES.some(([k]) => k === color)) ponerDeNoche({ color }); }
export function alternarFoto() { ponerDeNoche({ foto: !leerApariencia().foto }); }
export function ponerLetra(letra) {
  escribir({ ...leerApariencia(), letra: Number(letra) });
  aplicarLetra();
}
