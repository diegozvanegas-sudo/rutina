// Estilos del armazón de la app y de lo que todavía es HTML en texto: lo que antes estaba en estilos.css y de verdad se
// usa (medido recorriendo toda la app en computador y celular). La estructura (la vista, la barra lateral y la de arriba en el
// celular, el velo del menú), lo general (letra, títulos, enlaces, campos), el cronómetro flotante, el reproductor, el aviso
// (toast), lo que pintan los HTML en texto (tablas del historial, la vista del PDF de Ventas, los puntos del plan) y la
// impresión del PDF del plan. Los colores salen del tema; las variables --x se dejan para el HTML en texto que las lea.
import { tokens as t, claro, noche, FOTO, LUZ } from '../tema';

// 🔥 Noche: la foto llena la pantalla y se queda quieta; encima, sombra y una luz cálida arriba. Va al final: gana a lo de arriba
const NOCHE = noche ? `
html { background: ${t.bg}; }
body { background: none; }
body::before { content: ""; position: fixed; top: 0; left: 0; right: 0; height: 100vh; height: 100lvh; z-index: -1; background: radial-gradient(90% 50% at 75% 8%, ${LUZ}, transparent 70%)${FOTO ? ', linear-gradient(rgba(14, 10, 7, .62), rgba(14, 10, 7, .5) 40%, rgba(14, 10, 7, .66)), url(fondo-gym.webp) 11% center / cover no-repeat' : ''}; }
h1 { font-size: 20px; margin: 8px 0 16px; }
h2 { font-size: 16px; margin: 0 0 8px; }
h3 { font-size: 16px; }
small, .nota-corta { font-size: 14px; }
.marca { font-size: 16px; }
input, select, textarea { background: ${t.campo}; border-radius: 16px; }
#vista { padding-top: 16px; }
.boton-notas { background: ${t.papel}; }
.flotante { background: ${t.papel}; }
/* Tarjeta dentro de tarjeta: un solo vidrio, el de afuera */
.MuiCard-root .MuiCard-root, [data-plegar] .MuiCard-root, [data-pliegue] .MuiCard-root { -webkit-backdrop-filter: none; backdrop-filter: none; background-image: none; box-shadow: none; }
@media (min-width: 900px) { #lateral { --vidrio: rgba(20, 14, 10, .88); } }
/* Sin vidrio si el equipo pide menos transparencia o no sabe desenfocar: fondos sólidos, para que se lea */
@media (prefers-reduced-transparency: reduce) { :root { --vidrio: ${t.papel}; } .MuiCard-root { background-color: ${t.papel}; -webkit-backdrop-filter: none; backdrop-filter: none; } }
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { :root { --vidrio: ${t.papel}; } .MuiCard-root { background-color: ${t.papel}; } }
@media print { body::before { display: none; } }
` : '';

export const ARMAZON = `:root {
  --bg: ${t.bg};
  --surface-2: ${t.surface2};
  --surface: ${t.surface};
  --line: ${t.line};
  --ink: ${t.ink};
  --muted: ${t.muted};
  --brand-ink: ${t.brandInk};
  --brand-soft: ${t.brandSoft};
  --brand: ${t.brand};
  --amarillo: ${t.amarillo};
  --verde: ${t.verde};
  --azul: ${t.azul};
  --rojo: ${t.rojo};
  --radio: ${t.radio}px;
  --vidrio: ${t.vidrio};
  --desenfoque: blur(20px) saturate(1.8);
  --filo: inset 0 1px 0 ${t.vidrioBrillo}, 0 8px 28px ${t.vidrioSombra};
  color-scheme: ${claro ? 'light' : 'dark'};
}
/* 🫧 Sin vidrio si el equipo pide menos transparencia o el navegador no sabe desenfocar: fondo sólido, para que se lea */
@media (prefers-reduced-transparency: reduce) { :root { --vidrio: ${t.surface}; --desenfoque: none; } }
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { :root { --vidrio: ${t.surface}; } }
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; background: transparent; }
/* Un texto sin espacios (un enlace, un código) se parte en vez de estirar su caja y salirse de la pantalla: nunca quitar */
body { visibility: visible; margin: 0; background: ${t.bg}; color: ${t.ink}; font: 16px/1.4 "Twemoji Country Flags", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; -webkit-tap-highlight-color: transparent; overflow-wrap: anywhere; }
h1 { font-size: 26px; margin: 4px 0 12px; }
h2 { font-size: 17px; margin: 0 0 10px; }
h3 { font-size: 17px; margin: 0; }
a { color: ${t.brand}; }
/* El <small> del navegador es 5/6 de la letra de al lado: nunca por debajo de 12 px */
small { color: ${t.muted}; font-size: max(12px, .8333em); }
.nota-corta { color: ${t.muted}; font-size: 14px; margin: 6px 0; }
.app { min-height: 100dvh; }
#vista { padding: 12px 16px calc(100px + var(--abajo, 0px) + env(safe-area-inset-bottom)); max-width: 760px; margin: 0 auto; }
.top-movil { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; padding: calc(8px + env(safe-area-inset-top)) 16px 8px; background: var(--vidrio); -webkit-backdrop-filter: var(--desenfoque); backdrop-filter: var(--desenfoque); border-bottom: 1px solid ${t.vidrioBorde}; }
.marca { display: flex; align-items: center; gap: 8px; font-size: 18px; }
.logo { width: 34px; height: 34px; border-radius: 10px; background: ${t.brandSoft}; display: grid; place-items: center; font-size: 18px; }
.icono { min-width: 44px; min-height: 44px; display: grid; place-items: center; font-size: 20px; text-decoration: none; background: none; border: 0; color: ${t.ink}; border-radius: 10px; cursor: pointer; }
.menu { font-size: 26px; width: 52px; height: 52px; background: ${t.surface2}; }
#lateral { --lat-x: 16px; position: fixed; top: calc(8px + env(safe-area-inset-top)); right: 8px; bottom: calc(8px + env(safe-area-inset-bottom)); z-index: 45; width: min(300px, 86vw); display: flex; flex-direction: column; gap: 18px; overflow-x: hidden; overflow-y: auto; scrollbar-width: thin; scrollbar-color: ${t.line} transparent; padding: 20px var(--lat-x); background: color-mix(in srgb, ${t.surface}, var(--vidrio)); -webkit-backdrop-filter: var(--desenfoque); backdrop-filter: var(--desenfoque); border: 1px solid ${t.vidrioBorde}; border-radius: 28px; transform: translateX(calc(100% + 16px)); transition: transform .22s ease; visibility: hidden; }
.menu-abierto #lateral { transform: none; visibility: visible; box-shadow: var(--filo); }
.velo { position: fixed; inset: 0; z-index: 44; background: ${t.velo}; }
/* Deslizar el menú hacia su borde lo cierra (main.js): el navegador no usa ese gesto (ni "atrás") */
#lateral, .velo { touch-action: pan-y; overscroll-behavior: contain; }
/* 📱 Celular: el menú del lado de tu mano y, con "una mano", ☰ abajo al alcance del pulgar y las secciones abajo */
.menu-pulgar { display: none; }
/* ☁️ Lo guardado y 🔎 Buscar en la barra de arriba del celular (armazon/Arriba.tsx) */
.arriba { margin-left: auto; display: flex; align-items: center; }
/* 📱 Barra de abajo (armazon/Abajo.tsx): solo en el celular; lo que flota abajo (📝, cronómetro) sube su alto (--abajo).
   Mientras escribes se esconde, para dejarle el espacio al teclado */
.abajo { display: none; }
@media (max-width: 899px) {
  .con-abajo { --abajo: 74px; }
  .con-abajo .abajo { display: flex; align-items: center; gap: 2px; position: fixed; left: 10px; right: 10px; bottom: calc(8px + env(safe-area-inset-bottom)); z-index: 41; height: 64px; max-width: 520px; margin-inline: auto; padding: 4px; background: var(--vidrio); -webkit-backdrop-filter: var(--desenfoque); backdrop-filter: var(--desenfoque); border: 1px solid ${t.vidrioBorde}; border-radius: 999px; box-shadow: var(--filo); }
  body.con-abajo:has(:is(input, textarea, select, [contenteditable="true"]):focus) { --abajo: 0px; }
  body.con-abajo:has(:is(input, textarea, select, [contenteditable="true"]):focus) .abajo { display: none; }
}
/* 📱 Deslizar una fila (main.js, data-deslizar): pasado el umbral se pinta de lo que va a hacer */
[data-deslizando="hecho"] { box-shadow: inset 6px 0 0 ${t.brand}, 0 0 0 2px ${t.brand} !important; }
[data-deslizando="abrir"] { box-shadow: inset -6px 0 0 ${t.azul}, 0 0 0 2px ${t.azul} !important; }
@media (max-width: 899px) {
  .mano-izquierda #lateral { right: auto; left: 8px; transform: translateX(calc(-100% - 16px)); }
  .menu-abierto.mano-izquierda #lateral { transform: none; }
  .una-mano .menu-pulgar { display: grid; place-items: center; position: fixed; right: 16px; bottom: calc(16px + env(safe-area-inset-bottom)); z-index: 43; width: 60px; height: 60px; border-radius: 50%; border: 0; font-size: 28px; background: ${t.brand}; color: ${t.brandInk}; box-shadow: 0 6px 20px ${t.velo}; cursor: pointer; }
  .una-mano.mano-izquierda .menu-pulgar { right: auto; left: 16px; }
  .una-mano:has(#flotante:not([hidden])) .menu-pulgar { bottom: calc(96px + env(safe-area-inset-bottom)); }
  .una-mano #lateral > div:first-of-type { margin-bottom: auto; }
  .una-mano #lateral nav[data-t="grupos"] { margin-top: auto; }
}
.velo[hidden] { display: none; }
.sin-sesion #lateral, .sin-sesion .top-movil .menu, .sin-sesion .abajo, .sin-sesion .arriba, .sin-sesion .menu-pulgar, .sin-sesion #flotante, .sin-sesion #reproductor { display: none !important; }
@media (min-width: 900px) {
  .sin-sesion .app { display: block; }
}
.sin-sesion #vista { max-width: none; }
@media (min-width: 900px) {
  .app { display: grid; grid-template-columns: minmax(0, 1fr) var(--ancho-barra, 260px); }
  .barra-compacta { --ancho-barra: 76px; }
  .barra-izquierda .app { grid-template-columns: var(--ancho-barra, 260px) minmax(0, 1fr); }
  .barra-izquierda #lateral { order: -1; }
  .barra-compacta .marca { justify-content: center; }
  .barra-compacta #lateral { --lat-x: 5px; margin-inline: 6px; border-radius: 22px; scrollbar-width: none; align-items: center; }
  .barra-compacta .ocultable, .barra-compacta .marca b, .barra-compacta .marca .logo, .barra-compacta .barra-organizar, .barra-compacta .resumen-lateral, .barra-compacta .asa-barra { display: none; }
  .top-movil, .velo { display: none; }
  #vista { padding: 24px 32px 120px; max-width: 1100px; width: 100%; }
  /* Aquí nada pasa por detrás del menú: es un panel flotante sin desenfoque (un backdrop-filter además encerraría el borde de
     cambiar el ancho, que es fixed). */
  #lateral { --lat-x: 8px; position: sticky; top: 8px; right: auto; bottom: auto; z-index: auto; width: auto; height: calc(100dvh - 16px); margin: 8px; transform: none; visibility: visible; transition: none; box-shadow: var(--filo); -webkit-backdrop-filter: none; backdrop-filter: none; background: linear-gradient(165deg, ${t.lente}, transparent 34%) ${t.surface}; }
}
@media (min-width: 1400px) {
  #vista[data-vista="hoy"] { max-width: 1640px; }
}
@media (min-width: 2000px) {
  #vista[data-vista="hoy"] { max-width: 2200px; }
}
input, select, textarea { font: inherit; color: ${t.ink}; background: ${t.bg}; border: 1px solid ${t.line}; border-radius: 10px; padding: 10px 12px; min-height: 48px; width: 100%; }
input:focus, select:focus, textarea:focus { outline: 2px solid ${t.brand}; outline-offset: 1px; }
textarea { resize: vertical; min-height: 60px; }
details summary { cursor: pointer; color: ${t.muted}; padding: 6px 0; }
@media (min-width: 900px) {
  #vista[data-vista="manana"] { max-width: 1640px; }
  #vista[data-vista="recordatorios"] { max-width: 1640px; }
}
.tabla-scroll { overflow-x: auto; }
.historial { width: 100%; border-collapse: collapse; font-size: 14px; }
.historial th, .historial td { padding: 6px 4px; text-align: center; }
.punto { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; font-size: 13px; font-weight: 800; color: ${t.brandInk}; background: color-mix(in srgb, ${t.verde} calc(var(--p) * 100%), ${t.surface2}); }
.musculo { color: ${t.muted}; font-size: 13px; white-space: nowrap; }
.esquema { font-weight: 700; }
.vt-papel { margin-top: 12px; padding: clamp(16px, 4vw, 40px); border-radius: 10px; background: ${t.papelFondo}; color: ${t.papelTinta}; font: 15px/1.5 system-ui, sans-serif; max-height: 80vh; overflow: auto; }
.vt-papel h1 { font-size: 26px; margin: 0; color: ${t.papelTinta}; }
.vt-papel h2 { font-size: 19px; margin: 22px 0 8px; color: ${t.papelTitulo}; }
.vt-papel h3 { font-size: 16px; margin: 14px 0 6px; color: ${t.papelTinta}; }
.vt-papel table { width: 100%; border-collapse: collapse; margin: 6px 0; font-size: 13px; display: block; overflow-x: auto; }
.vt-papel th, .vt-papel td { border-bottom: 1px solid ${t.papelLinea}; padding: 5px 6px; text-align: left; vertical-align: top; }
.vt-papel th { background: ${t.papelCabeza}; }
.vt-papel small { color: ${t.papelGris}; }
.flotante { position: fixed; left: 12px; right: 12px; bottom: calc(12px + var(--abajo, 0px) + env(safe-area-inset-bottom)); z-index: 40; display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 16px; background: ${t.flotanteFondo}; border: 1px solid ${t.brand}; box-shadow: 0 8px 30px ${t.velo}; overflow: hidden; }
.flotante[hidden], .descanso-a-la-vista .flotante { display: none; }
/* 📝 Notas: botón redondo siempre a la vista, abajo a la derecha; sube cuando hay cronómetro o ☰ de una mano */
.boton-notas { position: fixed; right: 16px; bottom: calc(16px + var(--abajo, 0px) + env(safe-area-inset-bottom)); z-index: 42; width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; font-size: 30px; font-weight: 800; color: ${t.brand}; cursor: pointer; padding: 0; text-decoration: none; background: ${t.surface2}; border: 2px solid ${t.brand}; box-shadow: 0 6px 20px ${t.velo}; }
.boton-notas:hover { background: ${t.brandSoft}; }
.boton-notas:focus-visible { outline: 3px solid ${t.brand}; outline-offset: 2px; }
.boton-notas[hidden], .sin-sesion .boton-notas { display: none; }
/* 🏋️ Gym de hoy: a la izquierda del ＋, a la misma altura, para no tapar dos filas. Si el ＋ no está (Notas), ocupa su lugar */
.boton-gym { font-size: 26px; }
body:has(#flotante:not([hidden])) .boton-notas { bottom: calc(96px + var(--abajo, 0px) + env(safe-area-inset-bottom)); }
@media (max-width: 899px) {
  .una-mano .boton-notas { bottom: calc(88px + env(safe-area-inset-bottom)); }
  .una-mano.mano-izquierda .boton-notas { right: auto; left: 18px; }
  .una-mano:has(#flotante:not([hidden])) .boton-notas { bottom: calc(168px + env(safe-area-inset-bottom)); }
  /* Mientras escribes, que no tape el campo ni el teclado */
  body:has(:is(input, textarea, select, [contenteditable="true"]):focus) .boton-notas { display: none; }
}
@media (min-width: 900px) {
  .boton-notas { right: calc(var(--ancho-barra, 260px) + 24px); bottom: 24px; }
  .barra-izquierda .boton-notas { right: 24px; }
  body:has(#flotante:not([hidden])) .boton-notas { bottom: 112px; }
}
/* El puesto del 🏋️ va después de las reglas de .boton-notas: si no, el right de esa clase lo pisa */
.boton-gym { right: calc(16px + 68px); }
body:has(#boton-notas[hidden]) .boton-gym { right: 16px; }
@media (max-width: 899px) {
  .una-mano.mano-izquierda .boton-gym { left: calc(18px + 68px); right: auto; }
  body.una-mano.mano-izquierda:has(#boton-notas[hidden]) .boton-gym { left: 18px; }
}
@media (min-width: 900px) {
  .boton-gym { right: calc(var(--ancho-barra, 260px) + 24px + 68px); }
  body.barra-izquierda .boton-gym { right: calc(24px + 68px); }
  body:has(#boton-notas[hidden]) .boton-gym { right: calc(var(--ancho-barra, 260px) + 24px); }
  body.barra-izquierda:has(#boton-notas[hidden]) .boton-gym { right: 24px; }
}
/* Celular: el ancho que ocupan los botones redondos. Una barra pegada abajo (Guardar) lo deja libre con pr y pl */
@media (max-width: 899px) {
  body:has(.boton-notas:not([hidden])) { --redondos-der: 68px; }
  body:has(#boton-gym):has(#boton-notas:not([hidden])) { --redondos-der: 136px; }
  body.una-mano.mano-izquierda:has(.boton-notas:not([hidden])) { --redondos-der: 0px; --redondos-izq: 68px; }
  body.una-mano.mano-izquierda:has(#boton-gym):has(#boton-notas:not([hidden])) { --redondos-der: 0px; --redondos-izq: 136px; }
}
/* Que el 📝 nunca tape lo último de la pantalla: el espacio de abajo crece cuando el botón sube (cronómetro, ☰ de una mano).
   En el computador, además, el contenido deja libre la columna del botón a la derecha */
body:has(.boton-notas:not([hidden])):has(#flotante:not([hidden])) #vista { padding-bottom: calc(170px + var(--abajo, 0px) + env(safe-area-inset-bottom)); }
@media (max-width: 899px) {
  .una-mano:has(.boton-notas:not([hidden])) #vista { padding-bottom: calc(160px + env(safe-area-inset-bottom)); }
  .una-mano:has(.boton-notas:not([hidden])):has(#flotante:not([hidden])) #vista { padding-bottom: calc(240px + env(safe-area-inset-bottom)); }
}
@media (min-width: 900px) {
  body:has(.boton-notas:not([hidden])) #vista { padding-right: 96px; }
  body:has(#boton-gym):has(#boton-notas:not([hidden])) #vista { padding-right: 168px; }
  body:has(.boton-notas:not([hidden])):has(#flotante:not([hidden])) #vista { padding-bottom: 184px; }
}
.reproductor { position: fixed; inset: 0; z-index: 50; background: ${t.bg}; display: flex; flex-direction: column; padding: calc(10px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom)); }
.reproductor[hidden] { display: none; }
.toast { position: fixed; left: 50%; top: calc(16px + env(safe-area-inset-top)); transform: translateX(-50%); z-index: 60; background: ${t.ink}; color: ${t.bg}; padding: 12px 18px; border-radius: 12px; font-weight: 700; max-width: calc(100% - 32px); box-shadow: 0 8px 24px ${t.sombraAviso}; pointer-events: none; }
.toast[hidden] { display: none; }
@media (min-width: 900px) {
  .flotante { left: auto; right: calc(var(--ancho-barra, 260px) + 24px); width: 380px; bottom: 24px; }
  .barra-izquierda .flotante { right: 24px; }
}
#toast button { margin-left: 10px; min-height: 36px; padding: 0 10px; background: none; border: 1px solid currentColor; border-radius: 8px; color: inherit; font: inherit; font-weight: 800; cursor: pointer; pointer-events: auto; }
details > summary { min-height: 44px; padding-top: 10px; padding-bottom: 10px; box-sizing: border-box; }
#toast { width: max-content; max-width: min(92vw, 520px); }
#imprimir { display: none; }
@media print {
  body.imprimiendo > *:not(#imprimir) { display: none !important; }
}
${NOCHE}`;
