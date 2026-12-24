// 📄 Hojas de vida: los datos de cada hoja, las dos plantillas (🎨 Diseño a dos columnas y 📄 Portales/ATS a una columna,
// copiadas de las hechas a mano), colores que siempre se leen, frases de ejemplo por cargo, importar/exportar y la
// revisión de si cabe en una página. Sin DOM: la pantalla (src/react/pantallas/HojasVida.tsx) y lo del navegador
// (src/hojas-de-vida-equipo.js: medir, foto, PDF) usan esto. Se guarda en e().hojasVida = { id: hoja } y va a la nube
// como una parte más (combinar.js la sube entera).

import { iso } from './fechas.js';

// ---------- Utilidades ----------
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const txt = (v, max = 600) => (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(/\r/g, '').trim().slice(0, max);
// Topes solo contra un archivo dañado: ninguna hoja real llega a tanto (la plantilla nunca corta lo que se escribió)
const lista = (v, max = 40) => (Array.isArray(v) ? v.slice(0, max) : []);
const numero = (v, min, max, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const COLOR = /^#[0-9a-f]{6}$/i;
const FOTO = /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i;
export const MAX_FOTO = 1500000; // ~1,1 MB de imagen (en el equipo se comprime a unos 40 KB antes de guardarla)

// ---------- Fechas (mes y año) ----------
export const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const MESES_LARGOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const mes = (ym, largo) => (MES.test(ym || '') ? (largo ? MESES_LARGOS : MESES_CORTOS)[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4) : '');
/** «May 2025 – Actual» (diseño) o «Mayo 2025 – Actual» (portales). hasta vacío = Actual */
export function rango(desde, hasta, largo = false) {
  const a = mes(desde, largo), b = hasta ? mes(hasta, largo) : 'Actual';
  return a ? a + ' – ' + b : hasta ? b : '';
}
/** Cuánto duró, contando el primer y el último mes: «8 meses», «1 año y 2 meses» */
export function duracion(desde, hasta, hoy = iso().slice(0, 7)) {
  const fin = hasta || hoy;
  if (!MES.test(desde || '') || !MES.test(fin)) return '';
  const n = (Number(fin.slice(0, 4)) - Number(desde.slice(0, 4))) * 12 + Number(fin.slice(5, 7)) - Number(desde.slice(5, 7)) + 1;
  if (n < 1) return '';
  if (n < 12) return n + (n === 1 ? ' mes' : ' meses');
  const a = Math.floor(n / 12), m = n % 12;
  return a + (a === 1 ? ' año' : ' años') + (m ? ' y ' + m + (m === 1 ? ' mes' : ' meses') : '');
}

// ---------- Colores del diseño ----------
// Combinaciones listas. La primera es la de la plantilla hecha a mano (exacta)
export const COMBINACIONES = [
  { id: 'azul', nombre: 'Azul y turquesa', principal: '#173a63', acento: '#3aa6a0', secundario: '#24588f', claro: '#eef3f8', linea: '#cfdbe8' },
  { id: 'verde', nombre: 'Verde y dorado', principal: '#1e4636', acento: '#b08a2e', secundario: '#2f6a52', claro: '#eff5f1', linea: '#cfe0d6' },
  { id: 'vino', nombre: 'Vino y coral', principal: '#4f1c2e', acento: '#c8644a', secundario: '#7a2e48', claro: '#f7eff2', linea: '#e6cfd8' },
  { id: 'grafito', nombre: 'Grafito y naranja', principal: '#262b33', acento: '#d0702e', secundario: '#46505e', claro: '#f1f3f5', linea: '#d5dae0' },
  { id: 'morado', nombre: 'Morado y rosa', principal: '#33245a', acento: '#c2558a', secundario: '#55408a', claro: '#f3f0f8', linea: '#dcd3ea' },
];
const canal = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const luminancia = (hex) => { const [r, g, b] = rgb(hex).map(canal); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contraste(a, b) { const x = luminancia(a), y = luminancia(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function aHsl(hex) {
  const [r, g, b] = rgb(hex).map((c) => c / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}
function deHsl(h, s, l) {
  s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return '#' + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
// Oscurece un color (sin cambiar el tono) hasta que tenga el contraste pedido contra el fondo
function oscurecer(hex, fondo, minimo) {
  let [h, s, l] = aHsl(hex), c = hex;
  while (contraste(c, fondo) < minimo && l > 0) { l -= 2; c = deHsl(h, s, l); }
  return c;
}
export const TEXTO_COLUMNA = '#e9eef5'; // el texto claro de la columna izquierda
/** Los colores que usa la plantilla. Si el elegido no se lee, se oscurece solo y se avisa */
export function colores(c = {}) {
  const principal = COLOR.test(c.principal || '') ? c.principal.toLowerCase() : COMBINACIONES[0].principal;
  const acento = COLOR.test(c.acento || '') ? c.acento.toLowerCase() : COMBINACIONES[0].acento;
  const lista = COMBINACIONES.find((x) => x.principal === principal && x.acento === acento);
  if (lista) return { azul: lista.principal, azul2: lista.secundario, acento: lista.acento, claro: lista.claro, linea: lista.linea, avisos: [] };
  const avisos = [];
  // Texto claro sobre el principal (columna izquierda) y el principal como texto sobre blanco (nombre, títulos)
  const azul = oscurecer(principal, TEXTO_COLUMNA, 4.5);
  if (azul !== principal) avisos.push('El color principal era muy claro para el texto blanco: lo oscurecí un poco.');
  const [h, s, l] = aHsl(azul);
  const azul2 = oscurecer(deHsl(h, s, l + 11), '#ffffff', 4.5);
  // El acento va de fondo de los íconos y de la fecha actual (texto blanco) y como texto del cargo
  const ac = oscurecer(acento, '#ffffff', 2.8);
  if (ac !== acento) avisos.push('El acento era muy claro para leerse sobre blanco: lo oscurecí un poco.');
  if (contraste(ac, azul) < 1.8) avisos.push('El acento casi no se distingue del color principal: prueba uno más claro o más vivo.');
  return { azul, azul2, acento: ac, claro: deHsl(h, Math.min(s, 45), 95), linea: deHsl(h, Math.min(s, 40), 86), avisos };
}

// ---------- La hoja: datos limpios ----------
const DONDE = ['ambas', 'diseno', 'portales'];
function cargoLimpio(c) {
  c = c && typeof c === 'object' ? c : {};
  return {
    id: txt(c.id, 30) || nuevoId(), cargo: txt(c.cargo, 120),
    desde: MES.test(c.desde || '') ? c.desde : '', hasta: MES.test(c.hasta || '') ? c.hasta : '',
    duracion: !!c.duracion,
    vinetas: lista(c.vinetas, 100).map((v) => (typeof v === 'string' ? { t: v } : v || {}))
      .map((v) => ({ id: txt(v.id, 30) || nuevoId(), t: txt(v.t, 400), en: DONDE.includes(v.en) ? v.en : 'ambas' })),
  };
}
/** Una hoja con todos sus campos y solo valores válidos (para una nueva, al abrirla y al importarla) */
// 🔠 Tamaño de la letra de cada hoja y formato: 1 = el de la plantilla. Solo crece la letra, no los espacios
export const TAMANOS_LETRA = [[1, 'Normal'], [1.05, '+5 %'], [1.1, '+10 %'], [1.15, '+15 %']];
const tamanoLetra = (v) => (TAMANOS_LETRA.some(([k]) => k === Number(v)) ? Number(v) : 1);
export const conLetra = (css, k) => (k === 1 ? css : css.replace(/font-size:([\d.]+)pt/g, (_, n) => 'font-size:' + Math.round(Number(n) * k * 100) / 100 + 'pt'));
export function normalizar(h) {
  h = h && typeof h === 'object' ? h : {};
  const d = h.datos && typeof h.datos === 'object' ? h.datos : {}, p = h.portales && typeof h.portales === 'object' ? h.portales : {};
  const c = h.colores && typeof h.colores === 'object' ? h.colores : {};
  return {
    id: txt(h.id, 30) || nuevoId(), nombre: txt(h.nombre, 80) || 'Hoja de vida',
    creada: txt(h.creada, 30), cambio: txt(h.cambio, 30),
    datos: { nombre: txt(d.nombre, 80), apellidos: txt(d.apellidos, 80), ciudad: txt(d.ciudad, 80), telefono: txt(d.telefono, 40), correo: txt(d.correo, 100), enlace: txt(d.enlace, 150) },
    foto: typeof h.foto === 'string' && h.foto.length <= MAX_FOTO && FOTO.test(h.foto) ? h.foto : '',
    titulo: txt(h.titulo, 150), tituloPortales: txt(h.tituloPortales, 150),
    perfil: txt(h.perfil, 1500), perfilPortales: txt(h.perfilPortales, 1500),
    experiencia: lista(h.experiencia, 40).map((x) => x || {}).map((x) => ({
      id: txt(x.id, 30) || nuevoId(), empresa: txt(x.empresa, 120), ciudad: txt(x.ciudad, 80), nota: txt(x.nota, 120),
      cargos: lista(x.cargos, 20).map(cargoLimpio),
    })),
    formacion: lista(h.formacion, 30).map((x) => x || {}).map((x) => ({ id: txt(x.id, 30) || nuevoId(), titulo: txt(x.titulo, 150), lugar: txt(x.lugar, 150), fecha: txt(x.fecha, 40) })),
    herramientas: lista(h.herramientas, 30).map((x) => x || {}).map((x) => ({ id: txt(x.id, 30) || nuevoId(), nombre: txt(x.nombre, 80), nivel: numero(x.nivel, 0, 100, 70) })),
    competencias: lista(h.competencias, 40).map((x) => txt(x, 80)).filter(Boolean),
    idiomas: lista(h.idiomas, 15).map((x) => x || {}).map((x) => ({ id: txt(x.id, 30) || nuevoId(), nombre: txt(x.nombre, 40), nivel: txt(x.nivel, 60), pct: numero(x.pct, 0, 100, 50) })),
    fortalezas: lista(h.fortalezas, 40).map((x) => txt(x, 60)).filter(Boolean),
    referencias: lista(h.referencias, 15).map((x) => x || {}).map((x) => ({ id: txt(x.id, 30) || nuevoId(), tipo: x.tipo === 'personal' ? 'personal' : 'laboral', nombre: txt(x.nombre, 100), detalle: txt(x.detalle, 150), telefono: txt(x.telefono, 40) })),
    portales: { herramientas: txt(p.herramientas, 400), administrativas: txt(p.administrativas, 400), personales: txt(p.personales, 400), idiomas: txt(p.idiomas, 200) },
    letra: { diseno: tamanoLetra(h.letra && h.letra.diseno), portales: tamanoLetra(h.letra && h.letra.portales) },
    colores: { principal: COLOR.test(c.principal || '') ? c.principal.toLowerCase() : COMBINACIONES[0].principal, acento: COLOR.test(c.acento || '') ? c.acento.toLowerCase() : COMBINACIONES[0].acento },
  };
}
export const nuevaHoja = (nombre = 'Mi hoja de vida', ahora = new Date().toISOString()) => ({ ...normalizar({ nombre }), creada: ahora, cambio: ahora });
/** Copia con ids nuevos (para tener una versión por cargo) */
export function duplicar(h, ahora = new Date().toISOString()) {
  const c = JSON.parse(JSON.stringify(h)), sinId = (l) => l.map((x) => ({ ...x, id: nuevoId() }));
  return normalizar({ ...c, id: nuevoId(), nombre: (h.nombre + ' (copia)').slice(0, 80), creada: ahora, cambio: ahora,
    experiencia: c.experiencia.map((x) => ({ ...x, id: nuevoId(), cargos: x.cargos.map((k) => ({ ...k, id: nuevoId(), vinetas: sinId(k.vinetas) })) })),
    formacion: sinId(c.formacion), herramientas: sinId(c.herramientas), idiomas: sinId(c.idiomas), referencias: sinId(c.referencias) });
}
/** Las laborales primero (y dentro de cada tipo, en el orden en que se escribieron) */
export const referenciasEnOrden = (refs) => [...refs.filter((r) => r.tipo !== 'personal'), ...refs.filter((r) => r.tipo === 'personal')];
/** Las hojas guardadas, la última que cambió primero */
export const hojasEnOrden = (est) => Object.values((est && est.hojasVida) || {}).filter((h) => h && h.id).sort((a, b) => String(b.cambio || '').localeCompare(String(a.cambio || '')));
/** Nombre del PDF: «Sara Muñoz - Hoja de vida (diseño)» (sin caracteres que los sistemas no aceptan en un archivo) */
export function nombreArchivo(h, formato) {
  const quien = (h.datos.nombre || h.datos.apellidos || h.nombre || 'Hoja de vida').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  return quien + ' - Hoja de vida (' + (formato === 'portales' ? 'portales ATS' : 'diseño') + ')';
}
// Lo que va en cada formato
const vinetasDe = (c, formato) => c.vinetas.filter((v) => v.t && (v.en === 'ambas' || v.en === formato));
const conTexto = (l, k) => l.filter((x) => x[k]);
const nombreCompleto = (d) => [d.nombre, d.apellidos].filter(Boolean).join(' ');

// ---------- Plantilla 🎨 Diseño (copia de moderna.html; las mismas medidas) ----------
const ICONOS = {
  telefono: 'M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z',
  correo: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z',
  ciudad: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z',
  enlace: 'M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z',
};
export function cssDiseno(col) {
  return `*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hv{--azul:${col.azul};--azul2:${col.azul2};--acento:${col.acento};--texto:#2b2f36;--gris:#6b7280;--claro:${col.claro};--linea:${col.linea};font-family:'Open Sans',Arial,sans-serif;color:var(--texto);font-size:9pt;line-height:1.38;background:#fff;width:210mm}
.hoja{width:210mm;height:297mm;display:grid;grid-template-columns:68mm 1fr;overflow:hidden}
aside{background:var(--azul);color:${TEXTO_COLUMNA};padding:11mm 7mm 8mm}
.foto{width:40mm;height:40mm;border-radius:50%;overflow:hidden;margin:0 auto 5mm;border:3px solid var(--acento)}
.foto img{width:100%;height:100%;object-fit:cover;object-position:50% 25%;display:block}
aside h3{font-family:Poppins,sans-serif;font-size:10.5pt;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#fff;border-bottom:1.5px solid var(--acento);padding-bottom:1.5mm;margin:4.5mm 0 2.6mm}
aside h3:first-of-type{margin-top:0}
.contacto div{display:flex;gap:2.5mm;align-items:flex-start;margin-bottom:2.2mm;font-size:8.6pt;word-break:break-all}
.ic{flex:0 0 5mm;height:5mm;border-radius:50%;background:var(--acento);display:grid;place-items:center}
.ic svg{width:3mm;height:3mm;fill:#fff}
aside ul{list-style:none}
aside li{margin-bottom:1.6mm;font-size:9pt;padding-left:3.5mm;position:relative}
aside li::before{content:"";position:absolute;left:0;top:1.9mm;width:1.4mm;height:1.4mm;border-radius:50%;background:var(--acento)}
.nivel{margin-bottom:2.4mm;font-size:9pt}
.barra{height:1.6mm;background:rgba(255,255,255,.18);border-radius:1mm;margin-top:1mm}
.barra i{display:block;height:100%;background:var(--acento);border-radius:1mm}
.ref{font-size:8.8pt;margin-bottom:3mm}
.ref b{color:#fff;display:block;font-weight:600}
.ref .tel{white-space:nowrap}
main{padding:9mm 11mm 6mm 10mm}
h1{font-family:Poppins,sans-serif;font-weight:700;font-size:24pt;line-height:1.05;color:var(--azul)}
h1 .ap{color:var(--azul2);font-weight:500}
.cargo{font-family:Poppins,sans-serif;font-size:11pt;font-weight:500;color:var(--acento);letter-spacing:.04em;margin:1.5mm 0 3mm;text-transform:uppercase}
.perfil{background:var(--claro);border-left:3px solid var(--acento);padding:2.6mm 3.5mm;border-radius:0 2mm 2mm 0;text-align:justify}
main h2{font-family:Poppins,sans-serif;font-size:12pt;font-weight:600;color:var(--azul);text-transform:uppercase;letter-spacing:.1em;margin:3.4mm 0 2mm;display:flex;align-items:center;gap:3mm}
main h2::after{content:"";flex:1;height:1.5px;background:linear-gradient(90deg,var(--acento),transparent)}
.exp{position:relative;padding-left:5mm;margin-bottom:2.2mm;border-left:1.5px solid var(--linea)}
.exp::before{content:"";position:absolute;left:-1.9mm;top:1mm;width:3.2mm;height:3.2mm;border-radius:50%;background:#fff;border:2px solid var(--acento)}
.exp.actual::before{background:var(--acento)}
.exp .t{display:flex;justify-content:space-between;gap:3mm;align-items:baseline}
.exp h4{font-family:Poppins,sans-serif;font-size:10.5pt;font-weight:600;color:var(--azul)}
.fecha{font-size:8.5pt;color:#fff;background:var(--azul2);padding:.4mm 2.2mm;border-radius:3mm;white-space:nowrap}
.exp.actual .fecha{background:var(--acento)}
.emp{color:var(--gris);font-weight:600;font-size:9pt;margin-bottom:1.2mm}
.exp ul{padding-left:4mm}
.exp li{margin-bottom:.1mm;font-size:8.8pt}
.rol{display:flex;justify-content:space-between;gap:3mm;align-items:baseline;font-family:Poppins,sans-serif;font-weight:600;font-size:9.5pt;color:var(--azul2);margin:1.2mm 0 .6mm}
.rol small{font-family:'Open Sans',Arial,sans-serif;font-weight:600;font-size:8.3pt;color:var(--gris);white-space:nowrap}
.ref i{display:block;font-style:normal;font-size:7.8pt;letter-spacing:.08em;text-transform:uppercase;color:var(--acento);font-weight:600;margin-bottom:.4mm}
.edu{display:grid;grid-template-columns:1fr auto;gap:0 3mm;margin-bottom:1.2mm}
.edu b{font-family:Poppins,sans-serif;font-weight:600;color:var(--azul);font-size:10pt}
.edu span{color:var(--gris);font-size:9pt}
.edu em{font-style:normal;font-size:8.5pt;color:var(--azul2);font-weight:600;text-align:right}
.chips{display:flex;flex-wrap:wrap;gap:1.6mm}
.chips span{background:var(--claro);color:var(--azul);border:1px solid var(--linea);border-radius:3mm;padding:.6mm 2.6mm;font-size:8.8pt;font-weight:600}`;
}
const ic = (k) => `<span class="ic"><svg viewBox="0 0 24 24"><path d="${ICONOS[k]}"/></svg></span>`;
const barra = (pct, ab = '') => `<div class="barra"${ab}><i style="width:${numero(pct, 0, 100, 0)}%"></i></div>`;

// Al editar sobre la vista, cada texto lleva el campo al que pertenece (data-ruta) y lo que no es texto suelto (fechas,
// barras, títulos de sección) dice qué parte del formulario abrir (data-abrir). Sin «editable» (PDF) no llevan nada
function marcas(editable) {
  return {
    r: (ruta) => (editable ? ' data-ruta="' + esc(ruta) + '"' : ''),
    ab: (parte) => (editable ? ' data-abrir="' + esc(parte) + '"' : ''),
  };
}
// Lista con cada renglón ligado a su campo: items = [[texto, ruta]]
const ulR = (items, r) => (items.length ? '<ul>' + items.map(([t, ruta]) => '<li' + r(ruta) + '>' + esc(t) + '</li>').join('') + '</ul>' : '');
// Varias piezas en un renglón («Empresa · Ciudad · Nota»), cada una con su campo
const piezas = (l, r, sep) => l.filter(([t]) => t).map(([t, ruta]) => '<span' + r(ruta) + '>' + esc(t) + '</span>').join(sep);
const rutaCargo = (x, c) => 'experiencia.' + x.id + '.cargos.' + c.id;

function cuerpoDiseno(h, hoy, editable) {
  const { r, ab } = marcas(editable), d = h.datos, izq = [], der = [];
  if (h.foto) izq.push(`<div class="foto" data-s="Foto"${ab('datos')}><img src="${esc(h.foto)}" alt="Foto"></div>`);
  const contacto = [['telefono', d.telefono], ['correo', d.correo], ['ciudad', d.ciudad], ['enlace', d.enlace]].filter(([, v]) => v);
  if (contacto.length) izq.push('<h3 data-s="Contacto"' + ab('datos') + '>Contacto</h3><div class="contacto">' + contacto.map(([k, v]) => '<div>' + ic(k) + '<span' + r('datos.' + k) + '>' + esc(v) + '</span></div>').join('') + '</div>');
  const herr = conTexto(h.herramientas, 'nombre');
  if (herr.length) izq.push('<h3 data-s="Herramientas"' + ab('herramientas') + '>Herramientas</h3>' + herr.map((x) => '<div class="nivel"><span' + r('herramientas.' + x.id + '.nombre') + '>' + esc(x.nombre) + '</span>' + barra(x.nivel, ab('herramientas')) + '</div>').join(''));
  if (h.competencias.length) izq.push('<h3 data-s="Competencias"' + ab('competencias') + '>Competencias</h3>' + ulR(h.competencias.map((t, i) => [t, 'competencias.' + i]), r));
  const idi = conTexto(h.idiomas, 'nombre');
  if (idi.length) izq.push('<h3 data-s="Idiomas"' + ab('idiomas') + '>Idiomas</h3>' + idi.map((x) => '<div class="nivel">' + piezas([[x.nombre, 'idiomas.' + x.id + '.nombre'], [x.nivel, 'idiomas.' + x.id + '.nivel']], r, ' · ') + barra(x.pct, ab('idiomas')) + '</div>').join(''));
  const refs = referenciasEnOrden(conTexto(h.referencias, 'nombre'));
  if (refs.length) {
    const cuantas = (t) => refs.filter((x) => x.tipo === t).length;
    const etiqueta = (x) => (x.tipo === 'personal' ? (cuantas('personal') > 1 ? 'Personales' : 'Personal') : (cuantas('laboral') > 1 ? 'Laborales' : 'Laboral'));
    // El teléfono en la misma línea si cabe con el cargo («Operario · 320…»); si no, debajo
    izq.push('<h3 data-s="Referencias"' + ab('referencias') + '>Referencias</h3>' + refs.map((x, i) => {
      const k = 'referencias.' + x.id + '.';
      return '<div class="ref">' + (i === 0 || refs[i - 1].tipo !== x.tipo ? '<i' + ab('referencias') + '>' + etiqueta(x) + '</i>' : '')
        + '<b' + r(k + 'nombre') + '>' + esc(x.nombre) + '</b>' + (x.detalle ? '<span class="d"' + r(k + 'detalle') + '>' + esc(x.detalle) + '</span>' : '')
        + (x.telefono ? (!x.detalle ? '' : (x.detalle + ' · ' + x.telefono).length <= 28 ? ' · ' : '<br>') + '<span class="tel"' + r(k + 'telefono') + '>' + esc(x.telefono) + '</span>' : '') + '</div>';
    }).join(''));
  }

  der.push('<h1 data-s="Nombre">' + (d.nombre ? '<span class="n"' + r('datos.nombre') + '>' + esc(d.nombre) + '</span>' : '')
    + (d.apellidos ? (d.nombre ? '<br>' : '') + '<span class="ap"' + r('datos.apellidos') + '>' + esc(d.apellidos) + '</span>' : '') + '</h1>');
  if (h.titulo) der.push('<div class="cargo" data-s="Cargo"' + r('titulo') + '>' + esc(h.titulo) + '</div>');
  if (h.perfil) der.push('<p class="perfil" data-s="Perfil"' + r('perfil') + '>' + esc(h.perfil) + '</p>');
  const exp = h.experiencia.map((x) => ({ ...x, cargos: x.cargos.filter((c) => c.cargo || vinetasDe(c, 'diseno').length) })).filter((x) => x.empresa || x.cargos.length);
  const vinetas = (x, c) => ulR(vinetasDe(c, 'diseno').map((v) => [v.t, rutaCargo(x, c) + '.vinetas.' + v.id + '.t']), r);
  if (exp.length) {
    der.push('<h2 data-s="Experiencia laboral"' + ab('experiencia') + '>Experiencia laboral</h2>' + exp.map((x) => {
      const actual = x.cargos.some((c) => !c.hasta && c.desde), e = 'experiencia.' + x.id;
      if (x.cargos.length <= 1) {
        const c = x.cargos[0] || cargoLimpio({}), f = rango(c.desde, c.hasta);
        return `<div class="exp${actual ? ' actual' : ''}"><div class="t"><h4${c.cargo ? r(rutaCargo(x, c) + '.cargo') : r(e + '.empresa')}>${esc(c.cargo || x.empresa)}</h4>${f ? '<span class="fecha"' + ab('experiencia') + '>' + esc(f) + '</span>' : ''}</div>`
          + '<div class="emp">' + piezas([[c.cargo ? x.empresa : '', e + '.empresa'], [x.ciudad, e + '.ciudad'], [x.nota, e + '.nota']], r, ' · ') + '</div>' + vinetas(x, c) + '</div>';
      }
      // Varios cargos en la misma empresa (ascensos): la empresa arriba con todo el tiempo y cada cargo con sus fechas
      const desdes = x.cargos.map((c) => c.desde).filter(Boolean).sort(), sigue = x.cargos.some((c) => !c.hasta);
      const hastas = x.cargos.map((c) => c.hasta).filter(Boolean).sort(), f = desdes.length ? rango(desdes[0], sigue ? '' : hastas[hastas.length - 1]) : '';
      return `<div class="exp${actual ? ' actual' : ''}"><div class="t"><h4${r(e + '.empresa')}>${esc(x.empresa)}</h4>${f ? '<span class="fecha"' + ab('experiencia') + '>' + esc(f) + '</span>' : ''}</div>`
        + '<div class="emp">' + piezas([[x.ciudad, e + '.ciudad'], [x.nota, e + '.nota']], r, ' · ') + '</div>'
        + x.cargos.map((c) => { const rg = [rango(c.desde, c.hasta), c.duracion ? duracion(c.desde, c.hasta, hoy) : ''].filter(Boolean).join(' · ');
          return '<div class="rol"><span' + r(rutaCargo(x, c) + '.cargo') + '>' + esc(c.cargo) + '</span>' + (rg ? '<small' + ab('experiencia') + '>' + esc(rg) + '</small>' : '') + '</div>' + vinetas(x, c); }).join('') + '</div>';
    }).join(''));
  }
  const edu = conTexto(h.formacion, 'titulo');
  if (edu.length) der.push('<h2 data-s="Formación"' + ab('formacion') + '>Formación</h2>' + edu.map((x) => { const k = 'formacion.' + x.id + '.';
    return '<div class="edu"><b' + r(k + 'titulo') + '>' + esc(x.titulo) + '</b><em' + r(k + 'fecha') + '>' + esc(x.fecha) + '</em><span' + r(k + 'lugar') + '>' + esc(x.lugar) + '</span></div>'; }).join(''));
  if (h.fortalezas.length) der.push('<h2 data-s="Fortalezas para el cargo"' + ab('fortalezas') + '>Fortalezas para el cargo</h2><div class="chips">' + h.fortalezas.map((t, i) => '<span' + r('fortalezas.' + i) + '>' + esc(t) + '</span>').join('') + '</div>');
  return '<div class="hoja"><aside data-col="izquierda">' + izq.join('') + '</aside><main data-col="derecha">' + der.join('') + '</main></div>';
}

// ---------- Plantilla 📄 Portales / ATS (copia de ats.html: una columna, solo texto, Arial) ----------
// El margen de la hoja va por dentro (@page sin margen): así el navegador no pone su encabezado ni su pie
export const cssPortales = () => `*{margin:0;padding:0;box-sizing:border-box}
.hv{font-family:Arial,Arimo,Helvetica,sans-serif;color:#111;font-size:9.6pt;line-height:1.3;background:#fff;width:210mm;padding:10mm 15mm;-webkit-box-decoration-break:clone;box-decoration-break:clone}
h1{font-size:20pt;letter-spacing:.02em}
.cargo{font-size:11pt;font-weight:bold;color:#1f3a63;margin:1mm 0 1.5mm}
.datos{font-size:9.8pt;color:#333}
h2{font-size:11pt;text-transform:uppercase;letter-spacing:.06em;color:#1f3a63;border-bottom:1px solid #1f3a63;padding-bottom:1mm;margin:3mm 0 1.5mm;break-after:avoid}
p{text-align:justify}
.t{display:flex;justify-content:space-between;gap:3mm;font-weight:bold;margin-top:1.6mm;break-after:avoid}
.t>span:last-child{white-space:nowrap}
.t i{font-weight:normal}
.emp{font-style:italic;color:#333;margin-bottom:1mm}
ul{padding-left:5mm}
li{margin-bottom:.2mm}`;

function cuerpoPortales(h, editable) {
  const { r, ab } = marcas(editable), d = h.datos, s = [];
  s.push('<h1 data-s="Nombre"' + ab('datos') + '>' + esc(nombreCompleto(d).toLocaleUpperCase('es')) + '</h1>');
  // Lo que se ve es lo que se edita: el texto propio de portales si lo hay, o el del diseño
  const titulo = h.tituloPortales || h.titulo;
  if (titulo) s.push('<div class="cargo" data-s="Cargo"' + r(h.tituloPortales ? 'tituloPortales' : 'titulo') + '>' + esc(titulo) + '</div>');
  const datos = [d.ciudad, d.telefono, d.correo, d.enlace].filter(Boolean);
  if (datos.length) s.push('<div class="datos" data-s="Datos">' + piezas([[d.ciudad, 'datos.ciudad'], [d.telefono, 'datos.telefono'], [d.correo, 'datos.correo'], [d.enlace, 'datos.enlace']], r, ' · ') + '</div>');
  const perfil = h.perfilPortales || h.perfil;
  if (perfil) s.push('<h2 data-s="Perfil profesional"' + ab('perfil') + '>Perfil profesional</h2><p' + r(h.perfilPortales ? 'perfilPortales' : 'perfil') + '>' + esc(perfil) + '</p>');
  const cargos = h.experiencia.flatMap((x) => x.cargos.filter((c) => c.cargo || vinetasDe(c, 'portales').length).map((c) => ({ x, c })));
  if (cargos.length) s.push('<h2 data-s="Experiencia laboral"' + ab('experiencia') + '>Experiencia laboral</h2>' + cargos.map(({ x, c }) => {
    const e = 'experiencia.' + x.id;
    return '<div class="t"><span><span' + (c.cargo ? r(rutaCargo(x, c) + '.cargo') : r(e + '.empresa')) + '>' + esc(c.cargo || x.empresa) + '</span></span><span' + ab('experiencia') + '>' + esc(rango(c.desde, c.hasta, true)) + '</span></div>'
      + '<div class="emp">' + piezas([[c.cargo ? x.empresa : '', e + '.empresa'], [x.ciudad, e + '.ciudad']], r, ' – ') + '</div>'
      + ulR(vinetasDe(c, 'portales').map((v) => [v.t, rutaCargo(x, c) + '.vinetas.' + v.id + '.t']), r);
  }).join(''));
  const edu = conTexto(h.formacion, 'titulo');
  if (edu.length) s.push('<h2 data-s="Formación académica"' + ab('formacion') + '>Formación académica</h2>' + edu.map((x) => { const k = 'formacion.' + x.id + '.';
    return '<div class="t"><span><span' + r(k + 'titulo') + '>' + esc(x.titulo) + '</span>' + (x.lugar ? ' – <i' + r(k + 'lugar') + '>' + esc(x.lugar) + '</i>' : '') + '</span><span' + r(k + 'fecha') + '>' + esc(x.fecha) + '</span></div>'; }).join(''));
  const hab = habilidadesPortales(h);
  // Editar un renglón de habilidades aquí lo deja escrito para portales (ya no sale solo de las listas)
  if (hab.length) s.push('<h2 data-s="Habilidades"' + ab('portales') + '>Habilidades</h2><ul>' + hab.map(([k, v]) => '<li><b' + ab('portales') + '>' + k + ':</b> <span' + r('portales.' + k.toLowerCase()) + '>' + esc(v) + '</span></li>').join('') + '</ul>');
  const refs = referenciasEnOrden(conTexto(h.referencias, 'nombre'));
  // En portales el «Cargo · Empresa» se muestra con coma: ese pedazo abre el formulario en vez de editarse encima
  if (refs.length) s.push('<h2 data-s="Referencias"' + ab('referencias') + '>Referencias</h2><ul>' + refs.map((x) => { const k = 'referencias.' + x.id + '.';
    return '<li><b' + ab('referencias') + '>' + (x.tipo === 'personal' ? 'Personal' : 'Laboral') + ':</b> '
      + piezas([[x.nombre, k + 'nombre'], [x.detalle.replace(/\s+·\s+/g, ', '), x.detalle.includes('·') ? '' : k + 'detalle'], [x.telefono, k + 'telefono']], (ruta) => (ruta ? r(ruta) : ab('referencias')), ' – ') + '</li>'; }).join('') + '</ul>');
  return s.join('');
}

/** Los renglones de «Habilidades» en portales: lo escrito para portales o, si no, sale de las listas */
export function habilidadesPortales(h) {
  const p = h.portales, punto = (t) => (t && !/[.;:!?]$/.test(t) ? t + '.' : t);
  const unir = (l) => punto(l.filter(Boolean).join(', '));
  return [
    ['Herramientas', p.herramientas || unir(h.herramientas.map((x) => x.nombre))],
    ['Administrativas', p.administrativas || unir(h.fortalezas)],
    ['Personales', p.personales || unir(h.competencias)],
    ['Idiomas', p.idiomas || punto(h.idiomas.filter((x) => x.nombre).map((x) => [x.nombre, x.nivel].filter(Boolean).join(' ')).join('; '))],
  ].filter(([, v]) => v);
}

// ---------- El documento completo ----------
/** { css, cuerpo }: el estilo y el HTML de la hoja (dentro de <div class="hv">), para la vista, medir e imprimir */
//   editable: cada texto lleva su campo (data-ruta) para escribir encima en la vista; el PDF sale sin eso
export function plantilla(h, formato, hoy, { editable = false } = {}) {
  h = normalizar(h);
  if (formato === 'portales') return { css: conLetra(cssPortales(), h.letra.portales), cuerpo: '<div class="hv" data-formato="portales">' + cuerpoPortales(h, editable) + '</div>' };
  const col = colores(h.colores);
  return { css: conLetra(cssDiseno(col), h.letra.diseno), cuerpo: '<div class="hv" data-formato="diseno">' + cuerpoDiseno(h, hoy, editable) + '</div>', avisos: col.avisos };
}
/** La página entera (para la vista previa en un iframe). fuentes: las reglas @font-face de la app */
export function documento(h, formato, { fuentes = '', titulo = '', hoy, editable = false } = {}) {
  const { css, cuerpo } = plantilla(h, formato, hoy, { editable });
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>' + esc(titulo || nombreArchivo(normalizar(h), formato)) + '</title><style>@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}'
    + fuentes + css + '</style></head><body>' + cuerpo + '</body></html>';
}

// ---------- ¿Cabe en una página? ----------
// medidas (en mm, las toma el navegador): { formato, columnas: [{ nombre, alto, limite, borde, piezas: [{ seccion, abajo }] }] }
//   alto: hasta dónde llega lo escrito · limite: hasta dónde se debería escribir (la hoja menos su margen de abajo)
//   borde: donde se acaba la hoja (lo que pase de ahí se corta) · piezas: cada bloque, su sección y dónde termina
// Devuelve { cabe, avisos: [{ grave, texto }] }. grave = se corta texto (diseño) o pasa a otra página (portales)
const NOMBRE_COLUMNA = { izquierda: 'la columna de color (izquierda)', derecha: 'la columna derecha', hoja: 'la hoja' };
export function revisarAlto(m) {
  const avisos = [];
  for (const c of m.columnas || []) {
    const pasa = Math.round((c.alto - c.limite) * 10) / 10;
    if (pasa <= 0.5) continue;
    const pieza = (c.piezas || []).find((p) => p.abajo > c.limite + 0.5), desde = pieza ? pieza.seccion : '';
    const donde = NOMBRE_COLUMNA[c.nombre] || c.nombre;
    if (m.formato === 'portales') {
      // Lo que pasa del margen de abajo sigue en una segunda hoja
      avisos.push({ grave: true, texto: `No cabe en una página: se pasa ${fmtMm(pasa)}${desde ? ' y desde «' + desde + '» sigue en una segunda hoja' : ''}.` });
    } else if (c.alto > (c.borde || c.limite) + 0.3) {
      avisos.push({ grave: true, texto: `No cabe: ${donde} se pasa ${fmtMm(pasa)} y se cortaría desde «${desde}». Quita o acorta algo de ahí.` });
    } else {
      avisos.push({ grave: false, texto: `Muy justa: ${donde} entra ${fmtMm(pasa)} en el margen de abajo${desde ? ', en «' + desde + '»' : ''}. Se ve, pero queda pegada al borde.` });
    }
  }
  return { cabe: !avisos.some((a) => a.grave), avisos };
}
const fmtMm = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toString().replace('.', ',') + ' mm';

// ---------- Importar y exportar (.json de respaldo) ----------
export const TIPO_ARCHIVO = 'rutina-hoja-de-vida';
export const paraExportar = (h, ahora = new Date().toISOString()) => ({ tipo: TIPO_ARCHIVO, version: 1, exportada: ahora, hoja: normalizar(h) });
/** Lee un .json exportado (o una hoja suelta). Devuelve la hoja limpia con un id nuevo o lanza un Error con el motivo */
export function leerImportado(texto, ahora = new Date().toISOString()) {
  if (typeof texto !== 'string' || !texto.trim()) throw new Error('El archivo está vacío.');
  if (texto.length > 3000000) throw new Error('El archivo es demasiado grande para ser una hoja de vida.');
  let o;
  try { o = JSON.parse(texto); } catch (err) { throw new Error('El archivo no es un .json válido.'); }
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('El archivo no tiene una hoja de vida.');
  if (o.tipo != null && o.tipo !== TIPO_ARCHIVO) throw new Error('Este archivo no es una hoja de vida de Rutina.');
  const h = o.tipo === TIPO_ARCHIVO ? o.hoja : o;
  if (!h || typeof h !== 'object' || Array.isArray(h)) throw new Error('El archivo no tiene una hoja de vida.');
  if (!h.datos && !h.experiencia && !h.perfil) throw new Error('El archivo no tiene datos de una hoja de vida (nombre, perfil o experiencia).');
  if (h.foto && !(typeof h.foto === 'string' && FOTO.test(h.foto) && h.foto.length <= MAX_FOTO)) throw new Error('La foto del archivo no es una imagen válida (JPEG, PNG o WebP de menos de 1 MB).');
  return { ...normalizar(h), id: nuevoId(), creada: ahora, cambio: ahora };
}

// ---------- Frases de ejemplo por cargo ----------
// Para empezar a redactar: se insertan con un toque y se editan. Sin cifras inventadas: donde va un número queda «__»
export const FRASES = [
  { id: 'aux-admin', nombre: 'Auxiliar administrativa', claves: /administrativ|oficina|secretari|recepcion/i,
    perfil: ['Auxiliar administrativa con __ años de experiencia en archivo, atención al cliente y manejo de documentos.', 'Organizada y responsable, con buen manejo de Excel, Word y correo electrónico.'],
    vinetas: ['Recepción, radicación y archivo físico y digital de documentos.', 'Elaboración de cartas, informes y actas en Word y Excel.', 'Atención telefónica y presencial a clientes y proveedores.', 'Control de agenda, citas y correspondencia del área.', 'Apoyo en facturación, cuentas por pagar y conciliaciones básicas.', 'Manejo de caja menor y registro de gastos en hojas de control.', 'Actualización de bases de datos con __ registros mensuales.'],
    fortalezas: ['Gestión documental', 'Archivo', 'Atención al cliente', 'Excel', 'Organización'] },
  { id: 'aux-inmob', nombre: 'Auxiliar inmobiliaria', claves: /inmobiliari|arrend|finca raiz|finca raíz/i,
    perfil: ['Auxiliar inmobiliaria con experiencia en la administración de arrendamientos: atención a propietarios e inquilinos, contratos y seguimiento de cobros.'],
    vinetas: ['Comunicación permanente con propietarios sobre sus inmuebles, pagos, renovaciones y novedades.', 'Elaboración, revisión y archivo de contratos de arrendamiento y documentos de soporte.', 'Seguimiento de cobros: recordatorios de pago, control de pagos recibidos y reporte de pendientes.', 'Coordinación de reparaciones y daños entre propietarios e inquilinos hasta su solución.', 'Registro de inmuebles y novedades en el software inmobiliario.', 'Acompañamiento en entregas y recibos de inmuebles con su inventario.', 'Manejo de una cartera de __ inmuebles.'],
    fortalezas: ['Gestión de contratos', 'Control de cobros', 'Atención a propietarios', 'Seguimiento de casos'] },
  { id: 'call-agente', nombre: 'Agente de call center', claves: /agente|asesor(a)? comercial|call|contact|servicio al cliente/i,
    perfil: ['Agente de servicio y ventas con experiencia en atención telefónica y digital, enfocada en resolver al primer contacto y cumplir metas.'],
    vinetas: ['Atención de llamadas de entrada y salida para venta y servicio al cliente.', 'Venta de __ y venta cruzada de productos, con un promedio de __ ventas al mes.', 'Registro de cada gestión en el CRM y seguimiento a casos pendientes.', 'Manejo de objeciones y quejas con lenguaje claro y empático.', 'Cumplimiento de indicadores de calidad, tiempo de atención (AHT) y resolución.', 'Escalamiento de casos especiales al área correspondiente.'],
    fortalezas: ['Atención al cliente', 'Ventas', 'Manejo de CRM', 'Manejo de objeciones', 'Trabajo por metas'] },
  { id: 'call-super', nombre: 'Supervisora de call center', claves: /supervis|lider|líder|coordinador/i,
    perfil: ['Supervisora con experiencia liderando equipos de __ asesores, con seguimiento diario a metas e indicadores de ventas y calidad.'],
    vinetas: ['Supervisión de un equipo de __ asesores en __.', 'Seguimiento diario a ventas, calidad, resolución y AHT del equipo.', 'Capacitación y retroalimentación en procesos operativos y comerciales.', 'Gestión y resolución de novedades escaladas por clientes y colaboradores.', 'Elaboración de reportes de resultados para la jefatura de operaciones.', 'Planes de mejora para asesores por debajo de la meta.', 'Control de asistencia, turnos y pausas del equipo.'],
    fortalezas: ['Supervisión de equipos', 'Manejo de indicadores', 'Liderazgo', 'Retroalimentación', 'Reportes'] },
  { id: 'ventas', nombre: 'Asesora de ventas', claves: /venta|vendedor|tienda|almac|punto/i,
    perfil: ['Asesora de ventas con experiencia en atención en punto físico, manejo de caja e inventario, orientada al cliente y a cumplir metas.'],
    vinetas: ['Atención y asesoría a clientes en punto de venta.', 'Cumplimiento de metas de venta mensuales de $__.', 'Manejo de caja, cierres diarios y medios de pago.', 'Reposición, exhibición y control de inventario.', 'Orden y aseo del área de trabajo.', 'Fidelización de clientes y manejo de cambios y garantías.'],
    fortalezas: ['Ventas', 'Atención al cliente', 'Manejo de caja', 'Inventarios', 'Exhibición'] },
  { id: 'operario', nombre: 'Operario', claves: /operari|produccion|producción|bodega|planta|auxiliar de bodega/i,
    perfil: ['Operario con experiencia en procesos de producción, cumplimiento de normas de seguridad y trabajo en equipo.'],
    vinetas: ['Operación de __ según los procedimientos de la planta.', 'Alistamiento, empaque y despacho de pedidos.', 'Control de calidad del producto en cada etapa del proceso.', 'Cumplimiento de normas de seguridad industrial y uso de elementos de protección.', 'Registro de producción diaria y novedades del turno.', 'Orden, limpieza y clasificación del puesto de trabajo.'],
    fortalezas: ['Trabajo en equipo', 'Seguridad industrial', 'Control de calidad', 'Responsabilidad', 'Cumplimiento'] },
];
/** Las frases que más le sirven a un cargo (por su nombre); si no se reconoce, todas en orden */
export const frasesPara = (cargo) => { const t = String(cargo || ''); const una = FRASES.filter((f) => f.claves.test(t)); return una.length ? [...una, ...FRASES.filter((f) => !una.includes(f))] : FRASES; };
/** Dónde falta llenar un número en un texto («equipo de __ asesores») */
export const faltaLlenar = (t) => /__/.test(String(t || ''));
/** Las partes que todavía tienen un «__» por llenar (para avisar antes de descargar) */
export function porLlenar(h) {
  const partes = [];
  const mirar = (nombre, ...textos) => { if (textos.some(faltaLlenar) && !partes.includes(nombre)) partes.push(nombre); };
  mirar('Título', h.titulo, h.tituloPortales);
  mirar('Perfil', h.perfil, h.perfilPortales);
  for (const x of h.experiencia || []) for (const c of x.cargos || []) mirar('Experiencia (' + (c.cargo || x.empresa || 'sin nombre') + ')', c.cargo, ...(c.vinetas || []).map((v) => v.t));
  mirar('Fortalezas', ...(h.fortalezas || []));
  mirar('Competencias', ...(h.competencias || []));
  return partes;
}

// ---------- Campos por ruta (lo mismo en el formulario y al escribir sobre la vista) ----------
// «datos.nombre», «experiencia.<id>.cargos.<id>.vinetas.<id>.t», «fortalezas.3», «portales.herramientas»: en las listas
// de cosas se busca por id; en las de textos (competencias, fortalezas), por posición
const RAIZ = ['datos', 'titulo', 'tituloPortales', 'perfil', 'perfilPortales', 'experiencia', 'formacion', 'herramientas', 'competencias', 'idiomas', 'fortalezas', 'referencias', 'portales'];
const MAXIMO = { perfil: 1500, perfilPortales: 1500, t: 400, herramientas: 400, administrativas: 400, personales: 400, idiomas: 200 };
function paso(o, seg) {
  if (Array.isArray(o)) return o.find((x) => x && typeof x === 'object' && x.id === seg) ?? (/^\d+$/.test(seg) ? o[Number(seg)] : undefined);
  return o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, seg) ? o[seg] : undefined;
}
/** El texto de un campo (o undefined si la ruta no existe) */
export function leerRuta(h, ruta) {
  const s = String(ruta || '').split('.');
  if (!RAIZ.includes(s[0])) return undefined;
  let o = h;
  for (const seg of s) { o = paso(o, seg); if (o === undefined) return undefined; }
  return typeof o === 'string' ? o : undefined;
}
/** Cambia el texto de un campo. En competencias y fortalezas, dejarlo vacío lo quita. Devuelve si cambió */
export function ponerRuta(h, ruta, valor) {
  const s = String(ruta || '').split('.'), ultimo = s.pop();
  if (!RAIZ.includes(s.length ? s[0] : ultimo)) return false;
  let o = h;
  for (const seg of s) { o = paso(o, seg); if (!o || typeof o !== 'object') return false; }
  const v = txt(valor, MAXIMO[ultimo] || 150);
  if (Array.isArray(o)) {
    const i = Number(ultimo);
    if (!/^\d+$/.test(ultimo) || typeof o[i] !== 'string') return false;
    if (!v) { o.splice(i, 1); return true; }
    if (o[i] === v) return false;
    o[i] = v; return true;
  }
  if (typeof o[ultimo] !== 'string' || o[ultimo] === v) return false;
  o[ultimo] = v; return true;
}
