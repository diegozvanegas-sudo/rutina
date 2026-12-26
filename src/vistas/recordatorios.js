// Recordatorios: mantenimiento de la moto por km o por tiempo (lo que pase primero), los que se agreguen desde plantillas
// los que salen solos de Finanzas (pagos fijos y cuotas de deudas) y los eventos que no hay que perderse.
// La pantalla está en src/react/pantallas/Recordatorios.tsx; aquí quedan lo que está abierto, las acciones, las alertas
// (menú y Hoy) y los pendientes de hoy de la franja de arriba (diariosDeHoy, los pinta react/armazon/Avisos.tsx).
import { e, guardar, repintar } from '../estado.js';
import { iso, fechaCorta, sumarDias } from '../fechas.js';
import { estadoRecordatorio, proximoRecordatorio, tocaYa, repartirInicios, yaExiste, adivinarRecordatorio, GRUPOS, notaParaCopiar, enlaceDeNota } from '../recordatorios.js';
import { recordatorioRapido } from '../anotar-rapido.js';
import { nuevaTarea, esTarea, nombreEtiqueta } from '../tareas.js';
import { eventosCerca, cuandoFalta } from '../eventos.js';
import { recordatoriosAutomaticos, kmActual, leerMonto, agregarMovimiento, quitarMovimiento } from '../finanzas.js';
import { PLANTILLAS_RECORDATORIO, RUTINA_HOGAR } from '../datos_finanzas.js';
import { registrar, toast } from '../ui.js';
import { leerEntero } from '../numeros.js';
import { nuevoMovimiento } from './finanzas.js';
import { metodoRapido } from '../anotar-rapido.js';
import { leerTanqueo, previaTanqueo, resumenTanqueos, noCuadra, categoriaGasolina, gastoRepetido } from '../tanqueos.js';
import { basePlegable } from '../plegables.js';
import { ve } from '../permisos.js';
import { pendientesCirculo, cumplesCerca } from '../vida.js';

const r = () => e().recordatorios;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
// A qué categoría de Finanzas va el costo (lo de la moto, a transporte)
const categoriaDe = (x) => x.categoria || (x.vehiculo ? 'transporte' : 'otros');
const etiquetas = () => r().etiquetasTareas || [];
// Saca la tarea de Haciéndolo o de su etiqueta y devuelve cómo dejarla igual (para Deshacer)
const soltarTarea = (x) => {
  const { haciendo, etiqueta } = x;
  delete x.haciendo;
  delete x.etiqueta;
  return () => {
    delete x.haciendo;
    delete x.etiqueta;
    if (haciendo === true) x.haciendo = true;
    if (etiqueta) x.etiqueta = etiqueta;
  };
};
const vehiculo = (id) => r().vehiculos.find((v) => v.id === id) || null;
const km = (n) => Math.round(n).toLocaleString('es-CO') + ' km';
const ESTADOS = { vencido: 'Vencido', pronto: 'Pronto', 'al-dia': 'Al día', 'sin-dato': 'Sin registro', programado: 'Programado', pendiente: 'Pendiente', pagado: 'Pagado', pospuesto: 'Pospuesto', pausado: 'En pausa' };

// Lo que necesita atención: para el menú y para el tablero de Hoy
export function alertas(hoy = iso()) {
  const propios = r().lista.map((x) => ({ x, s: estadoRecordatorio(x, vehiculo(x.vehiculo), hoy) })).filter(({ s }) => !s.tarea && ['vencido', 'pronto', 'pendiente'].includes(s.estado)) // ✅ las tareas sin fecha no avisan: están en su pestaña
    .map(({ x, s }) => ({ nombre: x.nombre, icono: x.icono, estado: s.estado }));
  const auto = recordatoriosAutomaticos(e().finanzas, hoy).filter((a) => a.estado === 'vencido' || a.estado === 'pronto')
    .map((a) => ({ nombre: a.nombre, icono: a.tipo === 'corte' ? '✂️' : '💸', estado: a.estado, monto: a.monto }));
  const personas = pendientesCirculo(e().circulo, hoy).map(({ p, s }) => ({ nombre: 'Hablar con ' + p.nombre, icono: '👥', estado: s.estado }));
  const cumples = cumplesCerca(e().circulo, hoy).map(({ p, faltan }) => ({ nombre: 'Cumpleaños de ' + p.nombre + ' · ' + cuandoFalta(faltan), icono: '🎂', estado: 'pronto' }));
  const eventos = eventosCerca(r().eventos, hoy).map(({ x, s }) => ({ nombre: x.nombre + ' · ' + cuandoFalta(s.faltan), icono: x.icono || '🎟️', estado: 'pronto' }));
  return [...cumples, ...eventos, ...propios, ...auto, ...personas];
}

function regla(x) {
  if (x.diario) return 'Todos los días: sale arriba en toda la app hasta que lo marques';
  if (x.unaVez) return x.fecha ? 'Una sola vez: el ' + fechaCorta(x.fecha) + ' sale arriba en toda la app hasta que lo marques' : 'Tarea sin fecha: márcala cuando la hagas';
  if (x.diaMes && !x.cadaKm) return 'El día ' + x.diaMes + ' de cada mes';
  const partes = [];
  if (x.cadaKm) partes.push('cada ' + km(x.cadaKm));
  if (x.cadaMeses) partes.push('cada ' + x.cadaMeses + (x.cadaMeses === 1 ? ' mes' : ' meses'));
  if (x.cadaDias) partes.push('cada ' + x.cadaDias + (x.cadaDias === 1 ? ' día' : ' días'));
  if (!partes.length) return 'Sin fecha fija: solo guarda cuándo fue cada vez';
  return partes.join(' o ') + (partes.length > 1 ? ' (lo que pase primero)' : '');
}

const hace = (n) => (n <= 0 ? 'hoy' : n === 1 ? 'ayer' : 'hace ' + n + ' días');

// Una sola fila abierta: que = 'detalle' (solo ver) o el panel abierto dentro ('hecho', 'historial', 'editar').
// Vive fuera del HTML para que no se cierre al guardar un campo y repintar
let abierto = { id: null, que: null }, filtroEstado = '';
// Pestaña (📋 Resumen, 🔧 Todos, 🕘 Historial) y los filtros de Todos (categoría y frecuencia) y del Historial
let pestana = 'resumen', filtroGrupo = '', filtroFrec = '', verFiltros = false, histGrupo = '';
export function ponerPestana(p) { if (['resumen', 'todos', 'historial', 'tareas'].includes(p)) pestana = p; }
// 💡 Posibles: solo 3 del grupo hasta tocar «Ver las N»
let sugTodas = false;

// Lo que toca, en una línea, para la fila de la lista
function cuandoCorto(x, s, actual) {
  // Sin registro (ya lo dice la etiqueta): mejor cada cuánto toca
  if (s.estado === 'sin-dato') { const t = x.diario ? 'todos los días' : regla(x); return t[0].toUpperCase() + t.slice(1); }
  if (s.tarea) return 'Sin fecha';
  const p =proximoRecordatorio(x, s, actual);
  if (s.empieza) return p.titulo + ' · ' + fechaCorta(s.empieza);
  if (!p) return s.ultimo ? 'Último: ' + fechaCorta(s.ultimo.fecha) : 'Sin fecha fija';
  return p.titulo + (p.fecha ? ' · ' + (p.km != null ? '≈ ' : '') + fechaCorta(p.fecha) : '');
}

// ---------- 💡 Posibles para agregar: ideas por frecuencia; ＋ lo agrega (y lo deja abierto en Editar), ✕ lo descarta ----------
let sugVista = null;
const llano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

// ---------- Eventos ----------
const ESTADO_EVENTO = { hoy: ['pronto', 'Hoy'], pronto: ['pronto', ''], programado: ['programado', ''], 'por-confirmar': ['sin-dato', 'Por confirmar'] };
const buscar = (x) => 'https://www.google.com/search?q=' + encodeURIComponent(x.nombre + ' fecha');
const enlaceSeguro = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

let agregarAbierto = false;
// La fecha elegida en el aviso de arriba (react/armazon/Avisos.tsx): nunca después de hoy
export function fechaDelAviso(el, hoy = iso()) {
  const c = el && el.closest && el.closest('[data-aviso-rec]'), campo = c && c.querySelector('[name="fecha"]'), v = campo ? campo.value : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(v || '') && v <= hoy ? v : hoy;
}
let fechaPanel = null;
function gestionar(id, fecha) {
  abierto = { id, que: 'hecho' };
  pestana = 'todos';
  filtroEstado = '';
  fechaPanel = fecha && fecha !== iso() ? fecha : null;
  if (location.hash.split('/')[0] !== '#recordatorios') location.hash = '#recordatorios'; else repintar();
  // La fila queda a la vista con su panel abierto
  setTimeout(() => {
    const f = document.querySelector('[data-rec-id="' + id + '"]');
    if (f && f.scrollIntoView) f.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 150);
}
// Guarda un hecho y ofrece deshacerlo. Devuelve la función que lo quita
function anotarHecho(x, h) {
  x.hechos.push(h);
  x.hechos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  return () => { x.hechos.splice(x.hechos.indexOf(h), 1); guardar(); };
}
if (typeof document !== 'undefined') {
  // El panel abierto se cierra al tocar fuera de su tarjeta o con Escape. Lo editado ya se guardó al salir del campo;
  // "Otra fecha" se guarda con su botón, así que no se cierra si ya tiene algo escrito
  const cerrarPanel = () => {
    const caja = document.querySelector('[data-rec-id="' + abierto.id + '"] [data-rec]');
    if (caja && [...caja.querySelectorAll('input')].some((c) => c.value !== c.defaultValue)) return;
    abierto = { id: null, que: null };
    repintar();
  };
  document.addEventListener('click', (ev) => {
    if (!abierto.id || (ev.target.closest && ev.target.closest('[data-rec-id]'))?.dataset.recId === abierto.id) return;
    cerrarPanel();
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && abierto.id) cerrarPanel(); });
}

// Lo que necesita la pantalla de React (src/react/pantallas/Recordatorios.tsx): lo que está abierto y las reglas de texto
export const piezasRecordatorios = {
  ver: () => ({ abierto, filtro: filtroEstado, sug: sugVista, sugTodas, agregar: agregarAbierto, fechaPanel, pestana, filtroGrupo, filtroFrec, verFiltros, histGrupo }),
  ponerSug: (v) => { sugVista = v; },
  regla, hace, km, vehiculo, categoriaDe, llano, cuandoCorto, buscar, enlaceSeguro, ESTADOS, ESTADO_EVENTO,
};

// Franja arriba de toda la app (main.js) hasta que se toque ✓: lo de todos los días que aún no se marcó
// y cualquier recordatorio desde el día en que le toca (o cuando ya se cumplieron los km)
// Los recordatorios que tocan ya, para el aviso de arriba de cada pantalla (react/armazon/Avisos.tsx)
export function diariosDeHoy() {
  return r().lista.flatMap((x) => {
    const v = vehiculo(x.vehiculo), s = estadoRecordatorio(x, v);
    if (!tocaYa(x, s)) return [];
    const p = x.diario ? null : proximoRecordatorio(x, s, v ? kmActual(v.km) : null);
    const cuando = p ? (p.titulo === 'Hoy' ? 'Toca hoy' : p.titulo.startsWith('Hace ') ? 'Tocaba h' + p.titulo.slice(1) : p.titulo) : '';
    const nota = String(x.nota || '').trim(), copiar = notaParaCopiar(nota);
    return [{ id: x.id, icono: x.icono || '📌', nombre: x.nombre, cuando, nota, copiar, abrir: enlaceDeNota(nota), detalle: [cuando, copiar ? '' : nota].filter(Boolean).join(' · ') }];
  });
}

// ⛽ Un tanqueo (o solo los km). Devuelve true si guardó. Con pago, el gasto queda también en Finanzas (t.mov los une)
export function guardarTanqueo({ v, ...datos }) {
  const w = vehiculo(v), x = leerTanqueo(datos);
  if (!w) return false;
  const p = previaTanqueo(w, x, e().finanzas);
  if (p.tipo === 'sin-km') { toast('Escribe los km de la moto'); return false; }
  if (p.tipo === 'galones-mal') { toast('Revisa los galones, por ejemplo: 2,1'); return false; }
  if (x.gal == null && x.pago) { toast('Escribe también cuántos galones echaste'); return false; }
  const anterior = kmActual(w.km);
  if (anterior != null && x.km < anterior && !confirm('Es menos que lo último anotado (' + km(anterior) + '). ¿Guardar igual?')) return false;
  if (p.tramo && noCuadra(p.tramo.rinde, resumenTanqueos(w, e().finanzas).promedio) && !confirm('Daría ' + Math.round(p.tramo.rinde) + ' km por galón. ¿Están bien los km y los galones?')) return false;
  if (x.pago && x.pago < 1000 && !confirm('¿Pagaste solo $ ' + x.pago + '?')) return false;
  const lecturas = [...w.km], hoy = iso();
  const ponerKm = () => { w.km = [...w.km.filter((k) => k.fecha !== hoy), { fecha: hoy, km: x.km }]; };
  if (x.gal == null) {
    ponerKm();
    guardar();
    toast(w.nombre + ': ' + km(x.km), () => { w.km = lecturas; guardar(); });
    return true;
  }
  const fin = e().finanzas, conFinanzas = x.pago > 0 && ve('seccion', 'finanzas');
  // El mismo pago ya anotado a mano hoy: se une a ese gasto en vez de repetirlo
  const mismo = conFinanzas ? gastoRepetido(fin, r().vehiculos, x.pago) : null;
  const unir = mismo && confirm('Hoy ya anotaste un gasto de gasolina por ese valor. ¿Es este mismo? (Aceptar: no se repite)');
  const mov = conFinanzas && !unir ? agregarMovimiento(fin, { tipo: 'gasto', monto: x.pago, categoria: categoriaGasolina(fin), metodo: metodoRapido(fin), nota: 'Tanqueo ' + w.nombre, fecha: hoy }, hoy) : null;
  const t = { id: 'tq' + uid(), fecha: hoy, km: x.km, gal: x.gal, lleno: x.lleno, pago: x.pago, ...(mov || unir ? { mov: (mov || mismo).id } : {}) };
  ponerKm();
  (w.tanqueos ||= []).push(t);
  guardar();
  toast('⛽ ' + x.gal.toLocaleString('es-CO') + ' gal' + (p.tramo ? ' · ' + Math.round(p.tramo.rinde) + ' km por galón' : '') + (mov ? ' · gasto anotado' : ''), () => {
    w.tanqueos = w.tanqueos.filter((y) => y.id !== t.id);
    w.km = lecturas;
    if (mov) quitarMovimiento(fin, mov.id);
    guardar();
  });
  return true;
}

registrar({
  // Borra el tanqueo, su lectura del odómetro y su gasto en Finanzas; Deshacer devuelve los tres
  'rec-borrar-tanqueo'({ v, id }) {
    const w = vehiculo(v), t = w && (w.tanqueos || []).find((y) => y.id === id), fin = e().finanzas;
    if (!t) return;
    const hayGasto = t.mov && fin.movimientos.some((m) => m.id === t.mov);
    if (!confirm('¿Borrar el tanqueo del ' + fechaCorta(t.fecha) + ' (' + km(t.km) + ')?' + (hayGasto ? '\nTambién se borra su gasto en Finanzas.' : ''))) return;
    const lecturas = [...w.km], tanqueos = [...w.tanqueos];
    w.tanqueos = w.tanqueos.filter((y) => y.id !== id);
    // Si ese día hubo otro tanqueo, su lectura vuelve a ser la del día
    if (w.km.some((k) => k.fecha === t.fecha && k.km === t.km)) {
      const otros = w.tanqueos.filter((y) => y.fecha === t.fecha).map((y) => y.km);
      w.km = [...w.km.filter((k) => k.fecha !== t.fecha), ...(otros.length ? [{ fecha: t.fecha, km: Math.max(...otros) }] : [])];
    }
    const mov = hayGasto ? quitarMovimiento(fin, t.mov) : null;
    guardar();
    toast('🗑 Tanqueo borrado' + (mov ? ' con su gasto' : ''), () => { w.tanqueos = tanqueos; w.km = lecturas; if (mov) agregarMovimiento(fin, mov, mov.fecha); guardar(); });
  },
  // «Ver más →» de ＋ Anotar: la tarjeta de la moto en 📋 Resumen, abierta y a la vista
  'rec-ver-vehiculo'({ v }) {
    const w = vehiculo(v);
    if (!w) return;
    pestana = 'resumen';
    if (location.hash !== '#recordatorios') location.hash = '#recordatorios'; else repintar();
    const clave = basePlegable('recordatorios', w.icono + ' ' + w.nombre);
    let veces = 0;
    const ir = () => {
      const c = [...document.querySelectorAll('[data-plegable]')].find((x) => x.dataset.plegable === clave);
      if (!c) { if (++veces < 20) setTimeout(ir, 150); return; }
      if (c.dataset.estado === 'cerrada') c.querySelector('[data-t=plegar]').click();
      setTimeout(() => c.scrollIntoView({ block: 'start', behavior: 'smooth' }), 200);
    };
    setTimeout(ir, 150);
  },
  // 🔔 ✅ ＋ Anotar rápido: un recordatorio de una vez (con fecha) o una tarea (sin fecha), con solo el texto
  'rec-rapido'({ texto, fecha, hora }) {
    const x = recordatorioRapido(texto, { fecha, hora });
    if (!x) { toast('Escribe qué tienes que hacer'); return false; }
    const nuevo = { id: 'r' + uid(), creado: iso(), ...x };
    r().lista.push(nuevo);
    guardar();
    const cuando = nuevo.unaVez ? (nuevo.fecha ? (nuevo.fecha === iso() ? 'hoy' : nuevo.fecha === sumarDias(iso(), 1) ? 'mañana' : fechaCorta(nuevo.fecha)) : 'por hacer') : 'se repite';
    toast((nuevo.unaVez && !nuevo.fecha ? '✅ ' : '🔔 ') + nuevo.nombre + ' · ' + cuando + (nuevo.hora ? ' ' + nuevo.hora : ''), () => { r().lista.splice(r().lista.indexOf(nuevo), 1); guardar(); });
    return true;
  },
  // ✅ Tareas (pestaña ✅ Tareas): crear, marcar, reabrir y borrar. Editar nombre, fecha y nota va con «ed» (ruta de la lista)
  'tarea-crear'({ texto, fecha, etiqueta }) {
    const x = nuevaTarea(texto, fecha, 'r' + uid());
    if (!x) { toast('Escribe la tarea'); return; }
    const en = etiquetas().find((t) => t.id === etiqueta);
    if (en) x.etiqueta = en.id;
    r().lista.push(x);
    guardar();
    toast('✅ ' + x.nombre + (en ? ' · en ' + en.nombre : '') + (x.fecha ? ' · para el ' + fechaCorta(x.fecha) : ''), () => { r().lista.splice(r().lista.indexOf(x), 1); guardar(); });
  },
  'tarea-hecha'({ id }) {
    const x = r().lista.find((y) => y.id === id);
    if (!x || x.hechos.length) return;
    x.tarea = true;
    const volver = soltarTarea(x);
    const h = { fecha: iso() };
    x.hechos.push(h);
    guardar();
    toast('✓ ' + x.nombre, () => { x.hechos.splice(x.hechos.indexOf(h), 1); volver(); guardar(); });
  },
  // Pasa de Por hacer a Haciéndolo. No toca una ya hecha.
  'tarea-haciendo'({ id }) {
    const x = r().lista.find((y) => y.id === id);
    if (!x || x.hechos.length || x.haciendo === true) return;
    x.tarea = true;
    const volver = soltarTarea(x);
    x.haciendo = true;
    guardar();
    toast('▶ ' + x.nombre + ' · la estás haciendo', () => { volver(); guardar(); });
  },
  // 🏷️ Pasa una tarea (también una hecha) a una etiqueta propia
  'tarea-etiqueta'({ id, etiqueta }) {
    const x = r().lista.find((y) => y.id === id), t = etiquetas().find((y) => y.id === etiqueta);
    if (!x || !t) return;
    const antes = x.hechos, volver = soltarTarea(x);
    x.tarea = true;
    x.hechos = [];
    x.etiqueta = t.id;
    guardar();
    toast('🏷️ ' + x.nombre + ' · en ' + t.nombre, () => { x.hechos = antes; volver(); guardar(); });
  },
  'etiqueta-crear'({ id, nombre }) {
    const n = nombreEtiqueta(nombre, etiquetas());
    if (n.error) { toast(n.error); return; }
    const t = { id: id || 'et' + uid(), nombre: n.nombre };
    r().etiquetasTareas = [...etiquetas(), t];
    guardar();
    toast('🏷️ Etiqueta ' + t.nombre + ' creada');
  },
  'etiqueta-nombre'({ id }, el) {
    const t = etiquetas().find((y) => y.id === id);
    if (!t) return;
    const n = nombreEtiqueta(el.value, etiquetas(), id);
    if (n.error) { toast(n.error); repintar(); return; }
    if (n.nombre === t.nombre) return;
    t.nombre = n.nombre;
    guardar();
  },
  // Borra solo la etiqueta: sus tareas vuelven a Por hacer
  'etiqueta-borrar'({ id }) {
    const antes = etiquetas(), t = antes.find((y) => y.id === id);
    if (!t) return;
    const suyas = r().lista.filter((x) => x.etiqueta === id);
    r().etiquetasTareas = antes.filter((y) => y !== t);
    suyas.forEach((x) => { delete x.etiqueta; });
    guardar();
    toast('🗑 Etiqueta ' + t.nombre + ' borrada' + (suyas.length ? ' · sus tareas vuelven a Por hacer' : ''), () => {
      r().etiquetasTareas = antes;
      suyas.forEach((x) => { if (!x.hechos.length && !x.haciendo && !x.etiqueta) x.etiqueta = id; });
      guardar();
    });
  },
  // Para cuándo (vacío = sin fecha). La marca tarea: true hace que con fecha siga siendo tarea y no un recordatorio
  'tarea-fecha'({ id }, el) {
    const x = r().lista.find((y) => y.id === id);
    if (!x) return;
    x.tarea = true;
    if (/^\d{4}-\d{2}-\d{2}$/.test(el.value || '')) x.fecha = el.value; else delete x.fecha;
    guardar();
  },
  'tarea-reabrir'({ id }) {
    const x = r().lista.find((y) => y.id === id);
    if (!x) return;
    const antes = x.hechos, volver = soltarTarea(x);
    x.tarea = true;
    x.hechos = [];
    guardar();
    toast('↩ ' + x.nombre + ' vuelve a Por hacer', () => { x.hechos = antes; volver(); guardar(); });
  },
  'tarea-borrar'({ id }) {
    const k = r().lista.findIndex((y) => y.id === id);
    if (k < 0) return;
    const [x] = r().lista.splice(k, 1);
    guardar();
    toast('🗑 ' + x.nombre + ' borrada', () => { r().lista.splice(k, 0, x); guardar(); });
  },
  'tarea-borrar-hechas'() {
    const antes = [...r().lista], hechas = antes.filter((x) => esTarea(x) && x.hechos.length);
    if (!hechas.length) return;
    r().lista = antes.filter((x) => !hechas.includes(x));
    guardar();
    toast('🗑 ' + hechas.length + (hechas.length === 1 ? ' tarea hecha borrada' : ' tareas hechas borradas'), () => { r().lista = antes; guardar(); });
  },
  'evento-agregar'() {
    const val = (id) => document.getElementById(id), nombre = val('evento-nombre').value.trim();
    if (!nombre) { toast('Escribe qué evento es'); return; }
    const x = { id: 'ev' + uid(), nombre, icono: '🎟️', fecha: val('evento-fecha').value, hora: val('evento-hora').value, avisarDias: Number(val('evento-aviso').value) || 7, anual: val('evento-anual').checked };
    r().eventos.push(x);
    guardar();
    toast('🎟️ ' + nombre + ' agregado', () => { r().eventos.splice(r().eventos.indexOf(x), 1); guardar(); });
  },
  'rec-km'({ v }, el) {
    const n = leerEntero(el.value);
    if (!(n > 0)) return;
    const w = vehiculo(v), anterior = kmActual(w.km);
    if (anterior != null && n < anterior && !confirm('Es menos que lo último anotado (' + km(anterior) + '). ¿Guardar igual?')) return;
    w.km = w.km.filter((x) => x.fecha !== iso());
    w.km.push({ fecha: iso(), km: n });
    guardar();
    toast(w.nombre + ': ' + km(n));
  },
  'rec-hecho'({ id }, el) {
    const caja = el.closest('[data-rec]'), x = r().lista.find((y) => y.id === id);
    const val = (n) => { const c = caja.querySelector('[name="' + n + '"]'); return c ? c.value : ''; };
    const fecha = val('fecha') || iso(), kmHecho = val('km') ? leerEntero(val('km')) : null, costo = leerMonto(val('costo'));
    if (x.cadaKm && !(kmHecho > 0)) { toast('Escribe los km de la moto'); return; }
    const deshacer = anotarHecho(x, { fecha, km: kmHecho, costo: costo || 0 });
    abierto = { id: null, que: null };
    // El km del cambio también sirve como lectura del odómetro
    const w = vehiculo(x.vehiculo);
    if (w && kmHecho && !w.km.some((k) => k.fecha === fecha)) w.km.push({ fecha, km: kmHecho });
    if (costo) nuevoMovimiento({ tipo: 'gasto', monto: costo, categoria: categoriaDe(x), metodo: 'efectivo', nota: x.nombre, fecha });
    guardar();
    // Con costo no se ofrece deshacer: el gasto ya quedó en Finanzas y se corrige allá
    toast('✓ ' + x.nombre + ' registrado', costo ? null : deshacer);
  },
  'rec-borrar-hecho'({ id, k }) {
    const x = r().lista.find((y) => y.id === id), h = x && x.hechos[Number(k)];
    if (!h || !confirm('¿Borrar el registro del ' + fechaCorta(h.fecha) + (h.km != null ? ' (' + km(h.km) + ')' : '') + '?')) return;
    x.hechos.splice(Number(k), 1);
    guardar();
  },
  'rec-borrar-km'({ v, k }) {
    const w = vehiculo(v), l = w && w.km[Number(k)];
    if (!l || !confirm('¿Borrar la lectura de ' + km(l.km) + ' del ' + fechaCorta(l.fecha) + '?')) return;
    w.km.splice(Number(k), 1);
    guardar();
  },
  // Desde el aviso de arriba (o la fila): con la fecha que se eligió en el aviso; sin ella, hoy
  'rec-hoy'({ id }, el) {
    const x = r().lista.find((y) => y.id === id);
    if (!x) return;
    const fecha = fechaDelAviso(el), actual = x.cadaKm ? kmActual((vehiculo(x.vehiculo) || { km: [] }).km) : null;
    // Lo de km necesita saber con cuántos km fue (y si fue otro día, los km de hoy no sirven)
    // (desde la franja de otra pantalla: lleva a Recordatorios, donde queda abierto para escribirlos)
    if (x.cadaKm && (actual == null || fecha !== iso())) {
      gestionar(x.id, fecha);
      toast('Escribe los km de la moto');
      return;
    }
    if (x.hechos.some((h) => h.fecha === fecha)) { toast(x.nombre + ': ya estaba anotado el ' + fechaCorta(fecha)); return; }
    // 💸 Con valor: también queda el gasto en Finanzas y deshacer quita los dos
    const monto = Number(x.monto) > 0 ? Math.round(Number(x.monto)) : 0;
    const quitar = anotarHecho(x, { fecha, km: actual, costo: monto });
    const mov = monto ? agregarMovimiento(e().finanzas, { tipo: 'gasto', monto, categoria: categoriaDe(x), metodo: 'efectivo', nota: x.nombre, fecha }, fecha) : null;
    guardar();
    toast('✓ ' + x.nombre + ' · ' + (fecha === iso() ? 'hoy' : fechaCorta(fecha)) + (mov ? ' · gasto anotado' : ''), () => { if (mov) quitarMovimiento(e().finanzas, mov.id); quitar(); });
  },
  // Gestionar: abre ese recordatorio en Recordatorios con su panel de hecho (fecha, km, costo) a la vista
  'rec-gestionar'({ id }, el) { gestionar(id, fechaDelAviso(el)); },
  // Tocar la fila abre o cierra su detalle
  'rec-abrir'({ id }) {
    abierto = abierto.id === id ? { id: null, que: null } : { id, que: 'detalle' };
    // Desde 🔎 Buscar o el Resumen: la fila está en Todos
    if (abierto.id && pestana !== 'todos' && !document.querySelector('[data-rec-id="' + id + '"]')) { pestana = 'todos'; filtroEstado = ''; filtroGrupo = ''; filtroFrec = ''; }
    repintar();
    if (abierto.id) setTimeout(() => document.querySelector('[data-rec-id="' + id + '"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80);
  },
  // Dentro del detalle: tocar otra vez la misma pestaña la cierra y deja el detalle
  'rec-panel'({ id, q }) {
    abierto = { id, que: abierto.id === id && abierto.que === q ? 'detalle' : q };
    repintar();
  },
  'rec-filtro'({ v }) { filtroEstado = v; repintar(); },
  'rec-pestana'({ v }) { pestana = v; abierto = { id: null, que: null }; repintar(); window.scrollTo?.({ top: 0 }); },
  // Las cifras del Resumen llevan a Todos con ese estado
  'rec-ir'({ v }) { pestana = 'todos'; filtroEstado = v; filtroGrupo = ''; filtroFrec = ''; abierto = { id: null, que: null }; repintar(); window.scrollTo?.({ top: 0 }); },
  'rec-filtro-grupo'({ v }) { filtroGrupo = filtroGrupo === v ? '' : v; repintar(); },
  'rec-filtro-frec'({ v }) { filtroFrec = filtroFrec === v ? '' : v; repintar(); },
  'rec-ver-filtros'() { verFiltros = !verFiltros; repintar(); },
  'rec-limpiar-filtros'() { filtroEstado = ''; filtroGrupo = ''; filtroFrec = ''; repintar(); },
  'rec-hist-grupo'({ v }) { histGrupo = histGrupo === v ? '' : v; repintar(); },
  // ⏭️ Posponer N días (0 = quitar lo pospuesto); queda en su registro
  'rec-posponer'({ id, n }) {
    const x = r().lista.find((y) => y.id === id);
    if (!x) return;
    const dias = Number(n) || 0, antes = { hasta: x.posponerHasta, registro: (x.registro || []).slice() };
    if (dias > 0) {
      x.posponerHasta = sumarDias(iso(), dias);
      (x.registro ||= []).push({ fecha: iso(), tipo: 'pospuesto', hasta: x.posponerHasta });
    } else delete x.posponerHasta;
    abierto = { id: null, que: null };
    guardar();
    toast(dias > 0 ? '⏭️ ' + x.nombre + ' hasta el ' + fechaCorta(x.posponerHasta) : '↩ ' + x.nombre + ' ya no está pospuesto', () => {
      if (antes.hasta) x.posponerHasta = antes.hasta; else delete x.posponerHasta;
      x.registro = antes.registro;
      if (!x.registro.length) delete x.registro;
      guardar();
    });
  },
  // ↷ Omitir esta vez: corre la fecha como si se hubiera hecho, pero no cuenta en la racha ni en los gastos
  'rec-omitir'({ id }) {
    const x = r().lista.find((y) => y.id === id);
    if (!x) return;
    const actual = x.cadaKm ? kmActual((vehiculo(x.vehiculo) || { km: [] }).km) : null;
    if (x.cadaKm && actual == null) { toast('Anota primero los km de la moto'); return; }
    const quitar = anotarHecho(x, { fecha: iso(), km: actual, costo: 0, omitido: true });
    delete x.posponerHasta;
    abierto = { id: null, que: null };
    guardar();
    toast('↷ ' + x.nombre + ': omitido esta vez', quitar);
  },
  // ⏸️ Pausar / ▶️ Reanudar: en pausa no avisa nunca
  'rec-pausar'({ id }) {
    const x = r().lista.find((y) => y.id === id);
    if (!x) return;
    const deshacer = () => { if (x.pausado) delete x.pausado; else x.pausado = true; guardar(); };
    deshacer();
    abierto = { id: null, que: null };
    toast(x.pausado ? '⏸️ ' + x.nombre + ' en pausa' : '▶️ ' + x.nombre + ' otra vez activo', deshacer);
  },
  'rec-importante'({ id }) {
    const x = r().lista.find((y) => y.id === id);
    if (!x) return;
    if (x.importante) delete x.importante; else x.importante = true;
    guardar();
    toast(x.importante ? '⭐ ' + x.nombre + ': importante' : x.nombre + ': ya no es importante');
  },
  // 📅 Una fecha al año (cumpleaños, SOAT): se guarda como 'MM-DD'
  // 🎂 Cumpleaños de una persona del círculo: se guarda como 'MM-DD'
  'circulo-cumple'({ id }, el) {
    const p = (e().circulo || []).find((y) => y.id === id);
    if (!p) return;
    if (/^\d{4}-\d{2}-\d{2}$/.test(el.value || '')) p.cumple = el.value.slice(5); else delete p.cumple;
    guardar();
  },
  'rec-fecha-anual'({ id }, el) {
    const x = r().lista.find((y) => y.id === id);
    if (!x) return;
    if (/^\d{4}-\d{2}-\d{2}$/.test(el.value || '')) x.fechaAnual = el.value.slice(5); else delete x.fechaAnual;
    guardar();
  },
  'rec-sug-vista'({ v }) { sugVista = v; sugTodas = false; repintar(); },
  // 💸 Valor del pago: con valor, «✓ Pagado» anota también el gasto (vacío = no es un pago)
  'rec-monto'({ id }, el) {
    const x = r().lista.find((y) => y.id === id);
    if (!x) return;
    const n = leerMonto(el.value);
    if (n > 0) x.monto = Math.round(n); else delete x.monto;
    guardar();
  },
  'rec-sug-todas'() { sugTodas = !sugTodas; repintar(); },
  // 📅 Los que no tienen registro: el primer día de cada uno, repartido (no inventa historial: solo pone «empieza»)
  'rec-programar'() {
    const sin = r().lista.filter((x) => !x.diario && !x.cadaKm && !x.empieza && (x.cadaDias || x.cadaMeses) && estadoRecordatorio(x, vehiculo(x.vehiculo)).estado === 'sin-dato');
    if (!sin.length) { toast('No hay nada que programar'); return; }
    const plan = repartirInicios(sin);
    plan.forEach(({ x, empieza }) => { x.empieza = empieza; });
    guardar();
    toast('📅 ' + plan.length + ' programados en los próximos días', () => { plan.forEach(({ x }) => { delete x.empieza; }); guardar(); });
  },
  'rec-sug-quitar'({ n }) {
    const lista = (r().descartados ??= []);
    if (!lista.includes(n)) lista.push(n);
    guardar();
    toast('Listo: ya no sale «' + n + '»', () => { r().descartados = r().descartados.filter((x) => x !== n); guardar(); });
  },
  'rec-sug-volver'() { delete r().descartados; guardar(); },
  'rec-abrir-agregar'() {
    agregarAbierto = true;
    repintar();
    setTimeout(() => {
      // ＋ Nuevo abre el panel (Drawer) con el buscador listo para escribir
      document.getElementById('rec-buscar')?.focus({ preventScroll: true });
    }, 60);
  },
  'rec-agregar-alternar'() { agregarAbierto = !agregarAbierto; repintar(); },
  // Una sola frecuencia: días o meses
  'rec-frecuencia'({ id }, el) {
    const x = r().lista.find((y) => y.id === id), caja = el.closest('[data-rec-editar]');
    const n = Math.max(0, Math.round(Number(caja.querySelector('[name="cada"]').value)) || 0), dias = caja.querySelector('[name="unidad"]').value === 'dias';
    x.cadaDias = dias ? n : 0;
    x.cadaMeses = dias ? 0 : n;
    // Uno de una vez con frecuencia pasa a repetirse, desde su fecha
    if (x.unaVez && n) { delete x.unaVez; if (x.fecha && !x.hechos.length) x.empieza = x.fecha; delete x.fecha; }
    guardar();
  },
  // 🧽 Toda la rutina del hogar de un toque: agrega las que aún no tienes (por nombre) y se puede deshacer
  'rec-hogar'() {
    const tengo = new Set(r().lista.map((x) => llano(x.nombre)));
    const nuevos = RUTINA_HOGAR.filter((n) => !tengo.has(llano(n))).map((n) => PLANTILLAS_RECORDATORIO.find((p) => p.nombre === n)).filter(Boolean)
      .map((p) => ({ id: 'r' + uid(), creado: iso(), ...p, grupo: 'hogar', hechos: [] }));
    if (!nuevos.length) { toast('Ya tienes toda la rutina del hogar'); return; }
    r().lista.push(...nuevos);
    filtroEstado = '';
    pestana = 'todos';
    agregarAbierto = false;
    abierto = { id: null, que: null };
    guardar();
    toast('🧽 ' + nuevos.length + ' de la rutina del hogar agregados', () => { r().lista = r().lista.filter((x) => !nuevos.includes(x)); guardar(); });
  },
  // ✍️ Uno propio con lo escrito en el buscador: la categoría se adivina (o la elegida) y si no hay pista queda «Por asignar»
  'rec-crear'({ texto, grupo }) {
    const a = adivinarRecordatorio(texto);
    if (!a) return;
    const hay = yaExiste(r().lista, a.nombre);
    pestana = 'todos';
    filtroEstado = ''; filtroGrupo = ''; filtroFrec = '';
    agregarAbierto = false;
    if (hay) {
      abierto = { id: hay.id, que: 'detalle' };
      repintar();
      toast('Ya tienes «' + hay.nombre + '»: te lo dejo abierto');
      return;
    }
    const g = grupo && GRUPOS[grupo] ? grupo : a.grupo;
    const { porAsignar, porQue, frecuenciaDicha, ...datos } = a;
    const nuevo = { id: 'r' + uid(), creado: iso(), ...datos, grupo: g, icono: g === a.grupo ? a.icono : (GRUPOS[g] || '🔔').split(' ')[0], vehiculo: g === 'moto' && vehiculo('moto') ? 'moto' : '', hechos: [] };
    r().lista.push(nuevo);
    abierto = { id: nuevo.id, que: 'editar' };
    guardar();
    setTimeout(() => document.querySelector('[data-rec-id="' + nuevo.id + '"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    toast(nuevo.icono + ' ' + nuevo.nombre + ' agregado en ' + GRUPOS[g], () => { r().lista.splice(r().lista.indexOf(nuevo), 1); abierto = { id: null, que: null }; guardar(); });
  },
  'rec-agregar'({ k }) {
    const { grupo, ...p } = PLANTILLAS_RECORDATORIO[Number(k)];
    // Ya lo tienes (sin contar «Otro», que se puede repetir): se abre el que hay en vez de duplicarlo
    const hay = p.nombre !== 'Otro' && yaExiste(r().lista, p.nombre);
    pestana = 'todos';
    filtroEstado = ''; filtroGrupo = ''; filtroFrec = '';
    agregarAbierto = false;
    if (hay) {
      abierto = { id: hay.id, que: 'detalle' };
      repintar();
      setTimeout(() => document.querySelector('[data-rec-id="' + hay.id + '"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
      toast('Ya tienes «' + hay.nombre + '»: te lo dejo abierto');
      return;
    }
    const nuevo = { id: 'r' + uid(), creado: iso(), ...p, grupo, vehiculo: p.vehiculo && vehiculo(p.vehiculo) ? p.vehiculo : '', hechos: [] };
    r().lista.push(nuevo);
    filtroEstado = '';
    // Lleva a la fila nueva, abierta y lista para editar
    abierto = { id: nuevo.id, que: 'editar' };
    agregarAbierto = false;
    guardar();
    setTimeout(() => document.querySelector('[data-rec-id="' + nuevo.id + '"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    toast(p.icono + ' ' + p.nombre + ' agregado', () => { r().lista.splice(r().lista.indexOf(nuevo), 1); abierto = { id: null, que: null }; guardar(); });
  },
});
