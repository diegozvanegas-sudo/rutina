// 📄 Hojas de vida: lo que necesita el navegador (src/hojas-de-vida.js tiene las reglas y las plantillas).
//  - Las fuentes van dentro de la app (Poppins, Open Sans y Arimo, que mide igual que Arial): sin internet, o en un
//    celular sin Arial, la hoja mide lo mismo y el aviso de «no cabe» no se equivoca.
//  - medir(): pinta la hoja en un iframe del tamaño real (210 mm) y dice hasta dónde llega cada columna.
//  - imprimir(): pone la hoja sola en la página y abre «Imprimir → Guardar como PDF» (texto de verdad, que los portales
//    pueden leer). Sin márgenes del navegador, con fondos y con el nombre del archivo en el título.
//  - fotoCuadrada(): recorta la foto cuadrada y la deja en JPEG de 400 px (unos 30-50 KB) antes de guardarla.
import poppins500 from '@fontsource/poppins/files/poppins-latin-500-normal.woff2?url';
import poppins600 from '@fontsource/poppins/files/poppins-latin-600-normal.woff2?url';
import poppins700 from '@fontsource/poppins/files/poppins-latin-700-normal.woff2?url';
import openSans400 from '@fontsource/open-sans/files/open-sans-latin-400-normal.woff2?url';
import openSans600 from '@fontsource/open-sans/files/open-sans-latin-600-normal.woff2?url';
import openSans700 from '@fontsource/open-sans/files/open-sans-latin-700-normal.woff2?url';
import arimo400 from '@fontsource/arimo/files/arimo-latin-400-normal.woff2?url';
import arimo400i from '@fontsource/arimo/files/arimo-latin-400-italic.woff2?url';
import arimo700 from '@fontsource/arimo/files/arimo-latin-700-normal.woff2?url';
import arimo700i from '@fontsource/arimo/files/arimo-latin-700-italic.woff2?url';
import { plantilla, documento, revisarAlto, nombreArchivo } from './hojas-de-vida.js';

const FUENTES = [
  ['Poppins', 500, 'normal', poppins500], ['Poppins', 600, 'normal', poppins600], ['Poppins', 700, 'normal', poppins700],
  ['Open Sans', 400, 'normal', openSans400], ['Open Sans', 600, 'normal', openSans600], ['Open Sans', 700, 'normal', openSans700],
  ['Arimo', 400, 'normal', arimo400], ['Arimo', 400, 'italic', arimo400i], ['Arimo', 700, 'normal', arimo700], ['Arimo', 700, 'italic', arimo700i],
];
const absoluta = (u) => new URL(u, location.href).href;
export const cssFuentes = () => FUENTES.map(([f, w, s, u]) => `@font-face{font-family:'${f}';font-style:${s};font-weight:${w};font-display:block;src:url(${absoluta(u)}) format('woff2')}`).join('');
// Las fuentes cargadas en un documento (la vista previa o la página para imprimir)
async function fuentesListas(doc) {
  try { await Promise.all(FUENTES.map(([f, w, s]) => doc.fonts.load(`${s} ${w} 12px '${f}'`, 'Aá'))); await doc.fonts.ready; } catch (err) { /* sin la API de fuentes: se mide con lo que haya */ }
}
async function imagenesListas(raiz) {
  await Promise.all([...raiz.querySelectorAll('img')].map((im) => (im.complete ? Promise.resolve() : new Promise((ok) => { im.onload = ok; im.onerror = ok; }))));
}

const MM = 96 / 25.4; // px por mm (CSS)
// Hasta dónde llega lo escrito en cada columna, en mm desde arriba de la hoja (para revisarAlto)
function medidasDe(doc, formato) {
  const hv = doc.querySelector('.hv');
  if (!hv) return { formato, columnas: [] };
  const arriba = hv.getBoundingClientRect().top;
  const columna = (el, nombre) => {
    const abajo = parseFloat(doc.defaultView.getComputedStyle(el).paddingBottom) / MM;
    let seccion = nombre === 'izquierda' ? 'Foto' : 'Nombre';
    const piezas = [...el.children].map((x) => { if (x.dataset.s) seccion = x.dataset.s; return { seccion, abajo: (x.getBoundingClientRect().bottom - arriba) / MM }; });
    return { nombre, alto: piezas.length ? Math.max(...piezas.map((p) => p.abajo)) : 0, limite: 297 - abajo, borde: 297, piezas };
  };
  // Portales: una columna con 10 mm de margen abajo · Diseño: las dos columnas (lo que pase de 297 mm se corta)
  if (formato === 'portales') return { formato, columnas: [columna(hv, 'hoja')] };
  return { formato, columnas: [columna(hv.querySelector('aside'), 'izquierda'), columna(hv.querySelector('main'), 'derecha')] };
}

// Lo que se ve al pasar o tocar un texto de la vista para escribir encima (solo en la vista, nunca en el PDF)
const CSS_EDITAR = '[data-ruta]{cursor:text;border-radius:1px}[data-ruta]:hover{outline:1px dashed rgba(58,166,160,.95);outline-offset:1px}'
  + '[data-abrir]{cursor:pointer}[data-abrir]:hover{outline:1px dashed rgba(230,150,0,.95);outline-offset:1px}'
  + '[contenteditable="true"],[contenteditable="plaintext-only"]{outline:2px solid #3aa6a0!important;outline-offset:1px;background:rgba(58,166,160,.14)}';

// Escribir sobre la vista: tocar un texto lo vuelve editable (el cursor queda donde se tocó); Enter o salir guarda,
// Esc deshace. Lo que no es texto suelto abre su parte del formulario. iframe.__hv tiene las funciones de la pantalla
function activarEdicion(iframe, doc) {
  if (doc.__hvListo) return;
  doc.__hvListo = true;
  const estilo = doc.createElement('style');
  estilo.textContent = CSS_EDITAR;
  doc.head.appendChild(estilo);
  doc.addEventListener('click', (ev) => {
    const el = ev.target && ev.target.closest ? ev.target.closest('[data-ruta],[data-abrir]') : null, f = iframe.__hv || {};
    if (!el || el.isContentEditable) return;
    ev.preventDefault();
    if (!el.dataset.ruta) { if (f.alAbrir) f.alAbrir(el.dataset.abrir); return; }
    const antes = el.textContent;
    el.contentEditable = 'plaintext-only';
    if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
    el.focus();
    // El cursor donde se tocó (si el navegador lo sabe); si no, al final
    const sel = doc.getSelection(), punto = doc.caretRangeFromPoint ? doc.caretRangeFromPoint(ev.clientX, ev.clientY) : null;
    if (sel) { sel.removeAllRanges(); if (punto && el.contains(punto.startContainer)) sel.addRange(punto); else { const r = doc.createRange(); r.selectNodeContents(el); r.collapse(false); sel.addRange(r); } }
    if (f.alEmpezar) f.alEmpezar(el.dataset.ruta);
    let cancelado = false;
    const tecla = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); el.blur(); }
      else if (e.key === 'Escape') { e.preventDefault(); cancelado = true; el.textContent = antes; el.blur(); }
    };
    // Pegar: solo el texto (sin colores ni letras de otra página)
    const pegar = (e) => { e.preventDefault(); const t = (e.clipboardData && e.clipboardData.getData('text/plain')) || ''; doc.execCommand('insertText', false, t.replace(/\s+/g, ' ')); };
    const salir = () => {
      el.removeEventListener('keydown', tecla); el.removeEventListener('paste', pegar); el.removeEventListener('blur', salir);
      el.removeAttribute('contenteditable');
      const t = el.textContent.replace(/\s+/g, ' ').trim(), g = iframe.__hv || {};
      if (!cancelado && t !== antes.replace(/\s+/g, ' ').trim() && g.alEditar) g.alEditar(el.dataset.ruta, t);
      else if (g.alTerminar) g.alTerminar();
    };
    el.addEventListener('keydown', tecla); el.addEventListener('paste', pegar); el.addEventListener('blur', salir);
  });
}

/** Pinta la hoja en el iframe (la vista previa) y devuelve cómo quedó: { cabe, avisos, alto } (alto: hasta dónde
 *  llega lo escrito, en mm). editar: { alEditar(ruta, texto), alAbrir(parte), alEmpezar, alTerminar } para escribir encima */
export async function pintarYMedir(iframe, h, formato, editar = null) {
  const html = documento(h, formato, { fuentes: cssFuentes(), editable: !!editar });
  iframe.__hv = editar;
  // Mientras se escribe sobre la vista no se vuelve a pintar (se perdería lo que se está escribiendo)
  const escribiendo = iframe.contentDocument && iframe.contentDocument.activeElement && iframe.contentDocument.activeElement.isContentEditable;
  if (iframe.dataset.html !== html && !escribiendo) {
    iframe.dataset.html = html;
    await new Promise((ok) => { iframe.onload = () => ok(); iframe.srcdoc = html; });
  }
  const doc = iframe.contentDocument;
  if (!doc) return { cabe: true, avisos: [], alto: 297 };
  // En la vista, sin barras de desplazamiento dentro de la hoja (lo que no cabe ya lo dicen los avisos)
  if (iframe.dataset.t === 'hv-vista') doc.documentElement.style.overflow = 'hidden';
  if (editar) activarEdicion(iframe, doc);
  await fuentesListas(doc); await imagenesListas(doc);
  const m = medidasDe(doc, formato);
  return { ...revisarAlto(m), alto: Math.max(0, ...m.columnas.map((c) => c.alto)) };
}

/** Mide sin mostrar (antes de descargar, por si la vista no está abierta) */
export async function medir(h, formato) {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
  Object.assign(f.style, { position: 'fixed', left: '-10000px', top: '0', width: '210mm', height: '297mm', border: '0', visibility: 'hidden' });
  document.body.appendChild(f);
  try { return await pintarYMedir(f, h, formato); } finally { f.remove(); }
}

// ---------- Descargar en PDF (imprimir la hoja sola) ----------
// La hoja va en un shadow DOM (su estilo no toca la app) y, al imprimir, se esconde todo lo demás. Las fuentes se
// declaran en la página (en un shadow DOM no se cargan fuentes propias)
let imprimiendo = false;
export async function imprimir(h, formato) {
  if (imprimiendo) return;
  imprimiendo = true;
  const { css, cuerpo } = plantilla(h, formato);
  const estilo = document.createElement('style');
  estilo.id = 'hv-estilo-imprimir';
  estilo.textContent = cssFuentes() + '@page{size:A4;margin:0}'
    + '@media screen{#hv-imprimir{position:fixed!important;left:-10000px!important;top:0!important}}'
    + '@media print{html,body{margin:0!important;padding:0!important;background:#fff!important;height:auto!important;min-height:0!important;overflow:visible!important;width:auto!important}'
    + 'body>*:not(#hv-imprimir){display:none!important}#hv-imprimir{display:block!important;position:static!important}}';
  const caja = document.createElement('div');
  caja.id = 'hv-imprimir';
  const sombra = caja.attachShadow({ mode: 'open' });
  sombra.innerHTML = '<style>' + css + '</style>' + cuerpo;
  document.head.appendChild(estilo); document.body.appendChild(caja);
  const antes = document.title;
  document.title = nombreArchivo(h, formato);
  const limpiar = () => { estilo.remove(); caja.remove(); document.title = antes; imprimiendo = false; window.removeEventListener('afterprint', limpiar); };
  try {
    await fuentesListas(document); await imagenesListas(sombra);
    window.addEventListener('afterprint', limpiar);
    window.print();
    // Algunos navegadores del celular no avisan «afterprint»: se limpia igual al volver a la app
    setTimeout(() => { if (imprimiendo && document.visibilityState === 'visible') limpiar(); }, 60000);
  } catch (err) { limpiar(); throw err; }
}
// Para las pruebas: deja la hoja lista para imprimir sin abrir el diálogo (el PDF lo saca Chrome en la prueba)
export async function prepararImpresion(h, formato) {
  const print = window.print;
  window.print = () => {};
  try { await imprimir(h, formato); } finally { window.print = print; }
}
export function quitarImpresion() { window.dispatchEvent(new Event('afterprint')); }

// ---------- Foto ----------
export function leerArchivo(archivo) {
  return new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => mal(new Error('No se pudo leer el archivo')); r.readAsDataURL(archivo); });
}
export function cargarImagen(src) {
  return new Promise((ok, mal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => mal(new Error('No es una imagen que el navegador pueda abrir')); im.src = src; });
}
/** Recorte cuadrado: zoom 1 = el lado corto entero; x, y de 0 a 1 como object-position (0 = pegado a la izquierda o
 *  arriba, 0,5 = al medio; la plantilla usa 50 % 25 %). Devuelve un JPEG de «lado» px */
export function fotoCuadrada(im, { zoom = 1, x = 0.5, y = 0.25, lado = 400, calidad = 0.85 } = {}) {
  const corto = Math.min(im.naturalWidth, im.naturalHeight), t = corto / Math.max(1, zoom);
  const sx = Math.min(1, Math.max(0, x)) * (im.naturalWidth - t), sy = Math.min(1, Math.max(0, y)) * (im.naturalHeight - t);
  const c = document.createElement('canvas');
  c.width = c.height = Math.min(lado, Math.round(t));
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, sx, sy, t, t, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', calidad);
}
/** Una foto que llega de un archivo importado: si no es cuadrada o pesa mucho, se recorta como en la plantilla (arriba al 25 %) */
export async function fotoNormal(src) {
  if (!src) return '';
  const im = await cargarImagen(src);
  if (im.naturalWidth === im.naturalHeight && im.naturalWidth <= 400 && src.length < 90000) return src;
  return fotoCuadrada(im, { zoom: 1, x: 0.5, y: 0.25 });
}

// ---------- Archivos .json ----------
export function bajarArchivo(nombre, texto, tipo = 'application/json') {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo })), a = document.createElement('a');
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
