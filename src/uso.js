// 📊 Qué se usa de verdad: cuántas veces y cuándo fue la última vez que se abrió cada sección y cada pestaña, por cuenta y
// en este equipo (localStorage 'rutina.uso:<id>'; no va a la nube: el celular y el computador se usan distinto). Con eso el
// menú manda a "💤 Poco usado" lo que no se abre hace un mes, ⭐ ordena por lo que más usas y Ajustes muestra lo que más se usa.
// { desde: 'aaaa-mm-dd', s: { seccion: { n, ultima, pt } }, p: { 'seccion/pestaña': { n, ultima, pt } }, foto: { dia, s, p } }
// pt: puntaje que pierde la mitad cada VIDA_MEDIA días (lo reciente pesa más). foto: el orden del día, que no cambia hasta mañana
import { iso, sumarDias, diasEntre } from './fechas.js';

const BASE = 'rutina.uso';
let CLAVE = BASE;
// La cuenta que usa la app (estado.js): '' sin nube, ':<id>' con usuario, null mientras no se sabe quién entra (no se cuenta).
// Lo contado antes por equipo pasa a la primera cuenta que entre
export function usarCuentaUso(sufijo) {
  CLAVE = sufijo == null ? null : BASE + sufijo;
  if (!CLAVE || CLAVE === BASE) return;
  try {
    const viejo = localStorage.getItem(BASE);
    if (viejo && localStorage.getItem(CLAVE) == null) { localStorage.setItem(CLAVE, viejo); localStorage.removeItem(BASE); }
  } catch { /* sin almacenamiento */ }
}
// Días que se cuenta antes de mandar algo a Poco usado, y días sin abrir para que cuente como poco usado
export const DIAS_CONTANDO = 14, DIAS_SIN_ABRIR = 30;
// Nunca van a Poco usado: sin ellas no se vuelve a nada
const NUNCA = ['hoy', 'editar', 'ajustes'];

const vacio = (hoy = iso()) => ({ desde: hoy, s: {}, p: {} });
export function leerUso() {
  try { const u = CLAVE && JSON.parse(localStorage.getItem(CLAVE) || 'null'); return u && u.desde ? { s: {}, p: {}, ...u } : vacio(); } catch { return vacio(); }
}
function escribir(u) { if (CLAVE) try { localStorage.setItem(CLAVE, JSON.stringify(u)); } catch { /* sin almacenamiento: no se cuenta */ } }

// ---------- ⭐ Puntaje: lo que abres seguido y hace poco ----------
export const VIDA_MEDIA = 14;
// Puntaje a la fecha (lo contado antes de que existiera el puntaje vale sus veces)
export function puntaje(x, hoy = iso()) {
  if (!x || !x.ultima) return 0;
  const base = x.pt != null ? x.pt : x.n || 0, dias = Math.max(0, diasEntre(x.ultima, hoy));
  return base * Math.pow(0.5, dias / VIDA_MEDIA);
}
const redondo = (n) => Math.round(n * 1000) / 1000;
const una = (x, hoy) => ({ n: ((x || {}).n || 0) + 1, ultima: hoy, pt: redondo(puntaje(x, hoy) + 1) });
const puntajes = (m, hoy) => Object.fromEntries(Object.entries(m || {}).map(([k, x]) => [k, redondo(puntaje(x, hoy))]));
// La foto del día: los puntajes de la primera vez que se abre la app hoy. Puro: devuelve el uso con la foto (el mismo si ya era de hoy)
export function conFoto(u, hoy = iso()) {
  if (u.foto && u.foto.dia === hoy) return u;
  return { ...u, foto: { dia: hoy, s: puntajes(u.s, hoy), p: puntajes(u.p, hoy) } };
}
// La foto de hoy de esta cuenta (la toma y la guarda la primera vez del día)
export function fotoUso(hoy = iso()) {
  const u = leerUso(), c = conFoto(u, hoy);
  if (c !== u) escribir(c);
  return c.foto;
}
// Ids de mayor a menor puntaje; los empates y lo nunca abierto quedan en el orden que traían. 🏠 Hoy siempre primero
export function ordenarPorUso(ids, pts = {}) {
  const pt = (k) => (k === 'hoy' ? Infinity : pts[k] || 0);
  return ids.map((k, i) => [k, i]).sort((a, b) => pt(b[0]) - pt(a[0]) || a[1] - b[1]).map(([k]) => k);
}
// ⭐ Lo más usado: hasta 'max' ids (sin Hoy) con puntaje de al menos 'minimo'; si salen menos de 3, nada (aún no hay con qué)
export function masUsadasDe(ids, pts = {}, max = 5, minimo = 2) {
  const l = ordenarPorUso(ids.filter((k) => k !== 'hoy' && (pts[k] || 0) >= minimo), pts).slice(0, max);
  return l.length >= 3 ? l : [];
}
// Pestañas a la vista de una sección: tantas como las de siempre, las más abiertas (empates: las de siempre)
export function pestanasPorUso(seccion, ids, deSiempre, pts = {}) {
  const de = Object.fromEntries(ids.map((k) => [k, pts[seccion + '/' + k] || 0]));
  const pt = (k) => de[k] || 0;
  return [...deSiempre, ...ids.filter((k) => !deSiempre.includes(k))].map((k, i) => [k, i]).sort((a, b) => pt(b[0]) - pt(a[0]) || a[1] - b[1]).map(([k]) => k).slice(0, deSiempre.length);
}
// Las pestañas a la vista de una pantalla con «⋯ Más» (ui/Varios PestanasConMas): por uso si está prendido, si no las de siempre
export const principalesDe = (config, seccion, ids, deSiempre) => (ordenaPorUso(config) ? pestanasPorUso(seccion, ids, deSiempre, fotoUso().p) : deSiempre);
// ⭐ ¿Ordena por uso? Lo que eligió en Ajustes (config.barra.porUso); si nunca eligió, sí, salvo que haya ordenado el menú a mano
export function ordenaPorUso(config = {}) {
  const b = config.barra || {};
  return typeof b.porUso === 'boolean' ? b.porUso : !(config.orden && Array.isArray(config.orden.menu) && config.orden.menu.length);
}

// Suma una vez a la sección (y a la pestaña, si viene). Puro: devuelve el uso nuevo
export function sumar(u, seccion, pestana, hoy = iso()) {
  const r = { ...u, desde: u.desde || hoy, s: { ...u.s }, p: { ...u.p } }; // con su foto del día
  const uno = (m, k) => { m[k] = una(m[k], hoy); };
  if (seccion) uno(r.s, seccion);
  if (seccion && pestana) uno(r.p, seccion + '/' + pestana);
  return r;
}
export function anotarUso(seccion, pestana) {
  if (!seccion) return;
  escribir(sumar(leerUso(), seccion, pestana));
}
// Una pestaña abierta dentro de la sección en la que ya se está (no vuelve a contar la sección)
export function anotarPestana(seccion, pestana) {
  if (!seccion || !pestana) return;
  const u = leerUso(), k = seccion + '/' + pestana, hoy = iso();
  u.p[k] = una(u.p[k], hoy);
  escribir(u);
}

// Ids que no se abren hace DIAS_SIN_ABRIR días (o nunca, desde que se cuenta). Antes de DIAS_CONTANDO días contando, ninguno
export function pocoUsadas(ids, u = leerUso(), hoy = iso()) {
  if (!u.desde || u.desde > sumarDias(hoy, -DIAS_CONTANDO)) return [];
  const limite = sumarDias(hoy, -DIAS_SIN_ABRIR);
  return ids.filter((k) => !NUNCA.includes(k) && !((u.s[k] || {}).ultima >= limite));
}

// Lo más usado, de mayor a menor: [[id, n, ultima]]
export const masUsadas = (u = leerUso(), tipo = 's') => Object.entries(u[tipo] || {}).map(([k, x]) => [k, x.n, x.ultima]).sort((a, b) => b[1] - a[1]);
export const diasContando = (u = leerUso(), hoy = iso()) => Math.max(0, Math.round((new Date(hoy + 'T12:00:00') - new Date(u.desde + 'T12:00:00')) / 864e5));
export function reiniciarUso() { escribir(vacio()); }
