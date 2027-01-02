// El plan de comida de un día para mandar por WhatsApp: como texto (con *negritas* de WhatsApp) y como imagen (PNG),
// con los mismos datos que se ven en 🥗 Dieta → Hoy (las comidas, sus alimentos, kcal y macros, y lo ya comido)
import { fechaLarga, fechaCorta, hora, diaSemana, diasEntre } from './fechas.js';
import { totalPlan, totalComida } from './dieta.js';
import { entregarImagen } from './imagen.js';

const r0 = (n) => Math.round(n || 0);
const miles = (n) => r0(n).toLocaleString('es-CO');
const coma = (n) => String(n).replace('.', ',');

// Lo que va en el texto y en la imagen (sin pantalla, para poder probarlo).
// plan: { comidas: [{ nombre, items: [{ alimento, cant }] }] } · hechas: dias[fecha].comidas · tipo: la clave del plan
export function resumenDieta({ plan, alimentos, hechas = {}, tipo, titulo, fecha }) {
  const total = totalPlan(plan, alimentos), alimento = (id) => alimentos.find((a) => a.id === id);
  const comidas = plan.comidas.map((c, i) => {
    const t = totalComida(c, alimentos), marca = hechas[tipo + ':' + i];
    return {
      nombre: c.nombre, kcal: r0(t.kcal), p: r0(t.p), hecha: marca ? hora(marca.ts) : null,
      items: c.items.map((it) => { const a = alimento(it.alimento); return (a ? a.nombre : it.alimento) + (a && a.por !== 'libre' ? ' ' + coma(it.cant) + ' ' + (a.por === 'g' ? 'g' : 'u') : ''); }),
    };
  });
  // Lo comido, como en la pantalla (estado.js comidasDelDia): todas las comidas marcadas del día
  const comido = Object.values(hechas).reduce((s, x) => ({ kcal: s.kcal + ((x && x.kcal) || 0), p: s.p + ((x && x.p) || 0) }), { kcal: 0, p: 0 });
  return {
    titulo, fecha: fechaLarga(fecha), kcal: r0(total.kcal), p: r0(total.p), c: r0(total.c), g: r0(total.g),
    comido: { kcal: r0(comido.kcal), p: r0(comido.p) }, hechas: comidas.filter((c) => c.hecha).length, comidas,
  };
}

export function textoDieta(r) {
  const lineas = ['🍽️ *Mi plan de comida · ' + r.fecha + '*', r.titulo + ' — *' + miles(r.kcal) + ' kcal*', 'Proteína ' + r.p + ' g · Carbos ' + r.c + ' g · Grasa ' + r.g + ' g'];
  if (r.hechas) lineas.push('Llevo ' + r.hechas + ' de ' + r.comidas.length + ' comidas: ' + miles(r.comido.kcal) + ' kcal y ' + r.comido.p + ' g de proteína');
  for (const c of r.comidas) {
    lineas.push('', (c.hecha ? '✅' : '⬜') + ' *' + c.nombre + '* (' + miles(c.kcal) + ' kcal · P ' + c.p + ' g)' + (c.hecha ? ' · ' + c.hecha : ''));
    if (c.items.length) lineas.push('   ' + c.items.join(', '));
  }
  return lineas.join('\n');
}

// ---------- La imagen ----------
const W = 1080, M = 48, FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const T = { bg: '#101418', tarjeta: '#181e24', linea: '#2c3640', ink: '#e9eef2', muted: '#93a1ad', brand: '#3dd68c' };
const ANCHO_ITEMS = W - 2 * M - 56;

// Parte el texto en líneas que caben en el ancho (máximo "max" líneas, la última con "…")
function lineasDe(ctx, texto, ancho, max = 3) {
  // Una palabra más ancha que la línea (un enlace, un nombre sin espacios) se parte por letras
  const partir = (p) => { const out = []; let t = p; while (ctx.measureText(t).width > ancho && t.length > 1) { let n = t.length - 1; while (n > 1 && ctx.measureText(t.slice(0, n)).width > ancho) n--; out.push(t.slice(0, n)); t = t.slice(n); } return [...out, t]; };
  const palabras = texto.split(' ').flatMap(partir), lineas = [];
  let actual = '';
  for (const p of palabras) {
    const prueba = actual ? actual + ' ' + p : p;
    if (ctx.measureText(prueba).width <= ancho || !actual) actual = prueba;
    else { lineas.push(actual); actual = p; }
  }
  if (actual) lineas.push(actual);
  if (lineas.length > max) {
    const resto = lineas.slice(0, max);
    let u = resto[max - 1];
    while (u.length > 1 && ctx.measureText(u + '…').width > ancho) u = u.slice(0, -1);
    resto[max - 1] = u + '…';
    return resto;
  }
  return lineas;
}

export function dibujarDieta(canvas, r) {
  const ctx = canvas.getContext('2d'), f = (peso, px) => { ctx.font = peso + ' ' + px + 'px ' + FUENTE; };
  // Primero se miden los alimentos de cada comida para saber el alto
  f(400, 28);
  const items = r.comidas.map((c) => lineasDe(ctx, c.items.join(' · '), ANCHO_ITEMS));
  const altoComida = (i) => 76 + items[i].length * 38 + 18;
  canvas.width = W;
  canvas.height = 330 + r.comidas.reduce((h, _, i) => h + altoComida(i) + 16, 0) + 40;
  f(400, 28); // el cambio de tamaño borra la fuente
  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, canvas.height);
  let y = M + 50;
  f(800, 50); ctx.fillStyle = T.ink; ctx.fillText('🍽️ Mi plan de comida', M, y);
  y += 46; f(400, 30); ctx.fillStyle = T.muted; ctx.fillText(r.fecha.charAt(0).toUpperCase() + r.fecha.slice(1) + ' · ' + r.titulo, M, y);
  y += 64; f(800, 44); ctx.fillStyle = T.brand; ctx.fillText(miles(r.kcal) + ' kcal', M, y);
  f(600, 30); ctx.fillStyle = T.ink; ctx.textAlign = 'right'; ctx.fillText('P ' + r.p + ' g · C ' + r.c + ' g · G ' + r.g + ' g', W - M, y); ctx.textAlign = 'left';
  y += 26;
  const parte = r.kcal ? Math.min(1, r.comido.kcal / r.kcal) : 0;
  ctx.fillStyle = T.linea; ctx.beginPath(); ctx.roundRect(M, y, W - 2 * M, 14, 7); ctx.fill();
  if (parte) { ctx.fillStyle = T.brand; ctx.beginPath(); ctx.roundRect(M, y, Math.max(14, (W - 2 * M) * parte), 14, 7); ctx.fill(); }
  y += 44; f(400, 26); ctx.fillStyle = T.muted;
  ctx.fillText(r.hechas ? 'Llevo ' + r.hechas + ' de ' + r.comidas.length + ' comidas · ' + miles(r.comido.kcal) + ' kcal · ' + r.comido.p + ' g de proteína' : r.comidas.length + ' comidas en el día', M, y);
  y += 30;
  r.comidas.forEach((c, i) => {
    const h = altoComida(i);
    ctx.fillStyle = T.tarjeta; ctx.beginPath(); ctx.roundRect(M, y, W - 2 * M, h, 18); ctx.fill();
    if (c.hecha) { ctx.strokeStyle = T.brand; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(M + 1.5, y + 1.5, W - 2 * M - 3, h - 3, 17); ctx.stroke(); }
    ctx.fillStyle = c.hecha ? T.brand : T.linea; ctx.beginPath(); ctx.arc(M + 44, y + 46, 14, 0, 2 * Math.PI); ctx.fill();
    if (c.hecha) { f(800, 20); ctx.fillStyle = T.bg; ctx.textAlign = 'center'; ctx.fillText('✓', M + 44, y + 53); ctx.textAlign = 'left'; }
    f(700, 34); ctx.fillStyle = T.ink; ctx.fillText(c.nombre + (c.hecha ? '  ' : ''), M + 74, y + 58);
    if (c.hecha) { const w = ctx.measureText(c.nombre + '  ').width; f(400, 24); ctx.fillStyle = T.muted; ctx.fillText(c.hecha, M + 74 + w, y + 58); }
    f(600, 28); ctx.fillStyle = T.muted; ctx.textAlign = 'right'; ctx.fillText(miles(c.kcal) + ' kcal · P ' + c.p, W - M - 28, y + 58); ctx.textAlign = 'left';
    f(400, 28); ctx.fillStyle = T.ink;
    items[i].forEach((l, k) => ctx.fillText(l, M + 28, y + 76 + 30 + k * 38));
    y += h + 16;
  });
  return canvas;
}

// Crea la imagen y la comparte (WhatsApp, galería…); si el navegador no deja compartir archivos, la descarga
export function compartirDieta(r, fecha) {
  return entregarImagen(dibujarDieta(document.createElement('canvas'), r), 'plan de comida ' + fecha, 'Mi plan de comida');
}

// ---------- 🗓️ Las comidas de varios días: la semana (7 días, cada uno completo) y el mes (30 días) ----------
// En el mes los días se repiten: va un calendario con la letra del menú de cada día y, abajo, cada menú completo una sola vez
const DIA_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const COLOR_MENU = ['#3dd68c', '#5aa9ff', '#f5c542', '#ff8a5c', '#c792ea', '#4dd0e1', '#f06292', '#aed581', '#ffb74d', '#90a4ae'];
const letraDe = (i) => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1));

/** dias: [{ fecha, tipo, titulo, plan }] seguidos; los que no tienen plan de comida no salen.
 *  Devuelve { desde, hasta, kcal (promedio), dias: [{ …, menu }], menus: [{ letra, titulo, comidas, veces, … }] } */
export function resumenComidas({ dias, alimentos }) {
  const menus = [], claves = [], salida = [];
  for (const d of dias) {
    if (!d.plan || !d.plan.comidas || !d.plan.comidas.length) continue;
    const r = resumenDieta({ plan: d.plan, alimentos, tipo: d.tipo, titulo: d.titulo, fecha: d.fecha });
    const clave = d.tipo + JSON.stringify(r.comidas);
    let i = claves.indexOf(clave);
    if (i < 0) { i = claves.push(clave) - 1; menus.push({ letra: letraDe(i), titulo: d.titulo, kcal: r.kcal, p: r.p, c: r.c, g: r.g, comidas: r.comidas, veces: 0, desde: d.fecha }); }
    menus[i].veces++;
    salida.push({ fecha: d.fecha, nombre: DIA_SEMANA[diaSemana(d.fecha) - 1] + ' ' + fechaCorta(d.fecha), titulo: d.titulo, kcal: r.kcal, p: r.p, c: r.c, g: r.g, comidas: r.comidas, menu: i });
  }
  // Dos menús del mismo tipo de día (el del minicut y el de siempre): se dice desde cuándo va el segundo
  for (const m of menus) if (menus.find((x) => x.titulo === m.titulo) !== m) m.titulo += ' · desde el ' + fechaCorta(m.desde);
  return { desde: salida.length ? salida[0].fecha : null, hasta: salida.length ? salida[salida.length - 1].fecha : null,
    kcal: salida.length ? r0(salida.reduce((s, d) => s + d.kcal, 0) / salida.length) : 0, dias: salida, menus };
}

const fuente = (ctx, peso, px) => { ctx.font = peso + ' ' + px + 'px ' + FUENTE; };
const caja = (ctx, x, y, w, h, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const ALTO_TITULO = 112, ALTO_COMIDA = 42, ALTO_LINEA = 36;
// Una tarjeta con todas las comidas: se mide primero (pintar = false) para saber el alto de la imagen
function tarjetaComidas(ctx, y, x, pintar) {
  const ancho = W - 2 * M - 56, izq = M + 28, sangria = x.letra ? 64 : 0;
  fuente(ctx, 400, 27);
  const textos = x.comidas.map((c) => lineasDe(ctx, c.items.join(' · ') || '—', ancho, 8));
  const alto = ALTO_TITULO + textos.reduce((h, t) => h + ALTO_COMIDA + t.length * ALTO_LINEA + 12, 0) + 12;
  if (!pintar) return alto;
  caja(ctx, M, y, W - 2 * M, alto, 18, T.tarjeta);
  if (x.letra) { caja(ctx, izq, y + 24, 48, 48, 12, x.color); fuente(ctx, 800, 30); ctx.fillStyle = T.bg; ctx.textAlign = 'center'; ctx.fillText(x.letra, izq + 24, y + 59); ctx.textAlign = 'left'; }
  fuente(ctx, 800, 32); ctx.fillStyle = T.brand; ctx.textAlign = 'right';
  const kcal = miles(x.kcal) + ' kcal', wk = ctx.measureText(kcal).width;
  ctx.fillText(kcal, W - M - 28, y + 54); ctx.textAlign = 'left';
  fuente(ctx, 800, 34); ctx.fillStyle = T.ink; ctx.fillText(lineasDe(ctx, x.nombre, ancho - wk - 20 - sangria, 1)[0], izq + sangria, y + 54);
  fuente(ctx, 400, 25); ctx.fillStyle = T.muted; ctx.fillText(lineasDe(ctx, x.detalle, ancho - sangria, 1)[0], izq + sangria, y + 90);
  let yy = y + ALTO_TITULO;
  x.comidas.forEach((c, i) => {
    fuente(ctx, 600, 25); ctx.fillStyle = T.muted; ctx.textAlign = 'right';
    const kc = miles(c.kcal) + ' kcal', w = ctx.measureText(kc).width;
    ctx.fillText(kc, W - M - 28, yy + 28); ctx.textAlign = 'left';
    fuente(ctx, 700, 28); ctx.fillStyle = T.ink; ctx.fillText(lineasDe(ctx, c.nombre, ancho - w - 20, 1)[0], izq, yy + 28);
    fuente(ctx, 400, 27); ctx.fillStyle = '#c6d0d8';
    textos[i].forEach((l, k) => ctx.fillText(l, izq, yy + ALTO_COMIDA + 24 + k * ALTO_LINEA));
    yy += ALTO_COMIDA + textos[i].length * ALTO_LINEA + 12;
  });
  return alto;
}

/** modo: 'semana' (cada día completo) o 'mes' (calendario y menús) */
export function dibujarComidas(canvas, r, modo) {
  const ctx = canvas.getContext('2d'), mes = modo === 'mes', CAB = 190, HUECO = 8, CELDA = 112;
  const macros = (x) => 'P ' + x.p + ' g · C ' + x.c + ' g · G ' + x.g + ' g';
  const tarjetas = mes ? r.menus.map((m, i) => ({ letra: m.letra, color: COLOR_MENU[i % COLOR_MENU.length], nombre: m.titulo, detalle: m.veces + (m.veces === 1 ? ' día' : ' días') + ' · ' + macros(m), kcal: m.kcal, comidas: m.comidas }))
    : r.dias.map((d) => ({ nombre: d.nombre, detalle: d.titulo + ' · ' + macros(d), kcal: d.kcal, comidas: d.comidas }));
  const corre = mes ? diaSemana(r.desde) - 1 : 0, lugar = (d) => corre + diasEntre(r.desde, d.fecha);
  const filas = mes ? Math.floor(lugar(r.dias[r.dias.length - 1]) / 7) + 1 : 0, altoCal = mes ? 40 + filas * (CELDA + HUECO) + 24 : 0;
  const altos = tarjetas.map((x) => tarjetaComidas(ctx, 0, x, false));
  canvas.width = W; canvas.height = CAB + altoCal + altos.reduce((s, h) => s + h + 16, 0) + 32;
  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, canvas.height);
  fuente(ctx, 800, 48); ctx.fillStyle = T.ink; ctx.fillText(mes ? '🗓️ Mis comidas del mes' : '🍽️ Mis comidas de la semana', M, M + 48);
  fuente(ctx, 400, 29); ctx.fillStyle = T.muted; ctx.fillText('Del ' + fechaCorta(r.desde) + ' al ' + fechaCorta(r.hasta) + ' · promedio ' + miles(r.kcal) + ' kcal al día', M, M + 94);
  let y = CAB;
  if (mes) {
    const ancho = (W - 2 * M - 6 * HUECO) / 7;
    fuente(ctx, 600, 24); ctx.fillStyle = T.muted; ctx.textAlign = 'center';
    DIA_SEMANA.forEach((n, i) => ctx.fillText(n.slice(0, 3), M + i * (ancho + HUECO) + ancho / 2, y + 20));
    y += 40;
    for (const d of r.dias) {
      const n = lugar(d), x = M + (n % 7) * (ancho + HUECO), yy = y + Math.floor(n / 7) * (CELDA + HUECO), color = COLOR_MENU[d.menu % COLOR_MENU.length];
      caja(ctx, x, yy, ancho, CELDA, 14, T.tarjeta); caja(ctx, x, yy, ancho, 7, 3, color);
      fuente(ctx, 400, 21); ctx.fillStyle = T.muted; ctx.fillText(fechaCorta(d.fecha), x + ancho / 2, yy + 32);
      fuente(ctx, 800, 34); ctx.fillStyle = color; ctx.fillText(r.menus[d.menu].letra, x + ancho / 2, yy + 69);
      fuente(ctx, 600, 21); ctx.fillStyle = T.ink; ctx.fillText(miles(d.kcal), x + ancho / 2, yy + 98);
    }
    ctx.textAlign = 'left';
    y += filas * (CELDA + HUECO) + 24;
  }
  tarjetas.forEach((x, i) => { tarjetaComidas(ctx, y, x, true); y += altos[i] + 16; });
  return canvas;
}

export function compartirComidas(r, modo) {
  return entregarImagen(dibujarComidas(document.createElement('canvas'), r, modo), 'comidas ' + modo + ' ' + r.desde, modo === 'mes' ? 'Mis comidas del mes' : 'Mis comidas de la semana');
}
