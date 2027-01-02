// Gym: la pantalla está en src/react/pantallas/Gym.tsx (y GymDia.tsx, GymPlan12.tsx). Aquí quedan sus acciones (anotar series,
// reps, peso, variantes, biseries, cardio, semanas), lo que ve la pantalla (piezasGym) y las tarjetas que todavía usan Hoy y
// Progreso como texto HTML (tarjetaFuerza, tarjetaSemana, proximoEntreno, tarjetaCalentamiento)
import { e, guardar, repintar, alCambiar, semanaActual, abrirSemana, quitarSemana, dia as diaDe, sesionesDeFecha } from '../estado.js';
import { iso, lunesDe, sumarDias, fechaCorta, diaSemana, semanaDe } from '../fechas.js';
export { semanaActual };
import { tiemposDia, lineaTiempos, anotarEnEntreno, gruposDia, anotarHoras } from '../gym.js';
import { planCorto, videoValido } from '../entreno-hoy.js';
import { esDescarga, filaDe, ejDe, sinDescargas, rutinaDe, origenDescarga } from '../descarga.js';
import { diaEnMini } from '../minicut-gym.js';
import { claveCardio, hayCardio, textoCardio, estadoFila, repsDe, registrosDeFila, ultimoRegistro, sugerencia, resumenSemana, numero, formatoPeso, PIERNAS, historial, records, consejoEstancado, enBiserie, nombresBiserie, tieneVariantes, varianteDe, varianteActual, varianteEn, nombreConVariante, CAMINADA, textoCaminada, lineaDeEjercicio } from '../gym.js';
import { filasDeEsquema, DESCANSOS } from '../datos_iniciales.js';
import { partidos } from '../registro.js';
import { pesos as pesosCorporales } from '../dieta.js';
import { promptEntreno } from '../analisis.js';
import { articulacionesDe } from '../articulaciones.js';
import { planDe, nuevoPlan, molestiaDeDolor } from '../dolor.js';
import { siguienteSerie, fotoDecision } from '../decision-gym.js';
import { puedeElegirModo } from '../gym-modo.js';
import { miRol, correoSesion } from '../permisos.js';
import { listaMovilidad, marcarMovilidad, RUTINAS_MOVILIDAD } from '../movilidad.js';
import { CARDIO } from '../datos_iniciales.js';
import { tip, registrar, toast, copiarTexto } from '../ui.js';
import { iniciar, detener } from '../temporizador.js';
import { compartirImagen } from '../imagen.js';
import { compartirRutina } from '../imagen-rutina.js';
import './plan12.js';
import { rangoNivel, baseDe } from '../revision-gym.js';
import { congelarAntesDe } from '../rutina-versiones.js';
import { rutinaConExtras, buscarDia, diaDeEjercicio, extraDe, crearExtra, agregarAExtra, quitarDeExtra, quitarExtra } from '../dia-extra.js';
import { alternarCuidado } from '../progresion.js';
import { opcEj, esCorporal, pasoDe, ponerRir, recortarRirs, rirDeSerie } from '../gym.js';
import { interpretarGym, desdeFormulario, unidadParaHoja } from '../gym-rapido.js';
import { momento, buscarFila as filaEn, livianoHoy as esLiviano, metaDe as metaDeFila, metaVista as metaVistaDe, pesoDeHoy as pesoDeFila, veredictoFila as veredictoDe, decisionFila as decisionDe, subidasDelDia as subidasDe, olvidarSubidas } from '../peso-hoy.js';
import { pesoAlAnotar, textoPeso } from '../anotar-serie.js';
import { rirValido, repsValidas, conSerie, quitarSerie } from '../gym-toque.js';
import { topeConocido, topeDe, topePedido } from '../maquinas-tope.js';


let semanaVista = null, diaVista = null, editandoObjetivos = false, fuerzaEj = null;
// Ejercicio en el que vas: el último donde anotaste una serie (si le faltan) o el primero con series pendientes.
// enfocar: al abrir el día o terminar un ejercicio, la pantalla baja a ese y deja listo el campo de reps
let ultimoEj = null, actualId = null, enfocar = true;
// ⏭ Máquina ocupada: ejercicios que se dejan para después en esta visita (no cambia el orden de la rutina)
const saltados = new Set();
// Solo queda abierto el ejercicio en el que vas (y el último donde anotaste, para responder las reps en reserva);
// los demás son una fila con su resumen. manual: lo que se abrió o plegó a mano en este día (gana a lo automático)
let manual = {};
const estaAbierto = (clave, auto) => (clave in manual ? manual[clave] : auto);
// 🎯 Modo «Entrenando» (src/gym-foco.js): verTodo = tocaste «Ver todo» (vuelve la lista entera); elegido = el ejercicio
// que pusiste con ‹ › (si no, el que va). Solo en esta visita: no se guarda
let verTodo = false, elegido = null;
// La serie elegida para corregir su RIR, por fila (solo en esta visita)
const rirSerie = {};
// RIR elegido antes de tocar «＋ Serie», por fila. No se guarda hasta anotar la serie.
const rirPorAnotar = {};
if (typeof window !== 'undefined') window.addEventListener('hashchange', () => { if (location.hash.startsWith('#gym')) enfocar = true; });

// La sesión de hoy: la del día (si no descansas) o la que pasaste para hoy (estado.js sesionesDeFecha)
export function diaDeHoy() {
  return sesionesDeFecha(iso())[0] || null;
}
// Lo que el botón 🏋️ Gym de hoy necesita, ya plano (sin crear la semana si todavía no hay nada anotado)
export function gymRapidoDeHoy() {
  const d = diaDeHoy();
  if (!d || d.id === 'core') return null;
  const sem = semanaActual(), regs = (e().semanas || {})[sem] || {}, rut = rutinaConExtras(e(), sem);
  return {
    id: d.id, nombre: d.nombre,
    ejercicios: (d.ejercicios || []).map((ej) => {
      const filtro = tieneVariantes(ej) ? { ej, v: varianteEn(ej, regs, '') } : null;
      return {
        id: ej.id, nombre: nombreConVariante(ej, filtro && filtro.v), biserie: enBiserie(d.ejercicios, ej), corporal: !!(ej.calentamiento || esCorporal(ej)),
        filas: ej.filas.map((f0) => {
          const f = filaDe(f0, sem, e()), reg = regs[f0.id] || {};
          const ult = ultimoRegistro(e().semanas, f0, sem, filtro, rut), sug = pesoDeHoy(f, ej, sem, filtro);
          // Si hoy ya escribiste un peso (aunque no haya reps), la hoja muestra ese, no otra vez el sugerido.
          const escrito = numero(reg.peso);
          const pesoHoja = escrito != null ? escrito : (sug && sug.peso != null ? sug.peso : null);
          return { id: f0.id, series: f.series, min: f.min, max: f.max, tipo: f.tipo || f0.tipo || '', unidad: f.unidad || f0.unidad || '', reps: reg.reps || '', pesoSugerido: pesoHoja, unidadPeso: unidadParaHoja(reg, ult, sug) };
        }),
      };
    }),
  };
}
const registros = (sem) => (e().semanas[sem ?? semanaActual()] ??= {});
// ⚖️ El peso de hoy se decide en src/peso-hoy.js. Aquí solo se le dice qué estado y qué semana (la actual cuenta como «hoy»)
alCambiar(olvidarSubidas);
const cuando = (sem) => momento(e(), sem, { actual: semanaActual() });
const buscarFila = (clave, sem = semanaVista ?? semanaActual()) => filaEn(e(), sem, clave);
const ejDeFila = (f) => { const info = f && buscarFila(f.id); return info ? info.ej : null; };
export const sugerir = (f, ult, ej = ejDeFila(f)) => sugerencia(f, ult, opcEj(ej, ult));
export const livianoHoy = (sem) => esLiviano(cuando(sem));
export const metaDe = (f, ult, sem) => metaDeFila(cuando(sem), f, ult);
export const pesoDeHoy = (f, ej, sem, filtro = filtroEn(ej, sem)) => pesoDeFila(cuando(sem), ej, f, filtro);
const metaVista = (f, ej, sem, filtro = filtroEn(ej, sem)) => metaVistaDe(cuando(sem), ej, f, filtro);
export const veredictoFila = (ej, f, i, sem, v, meta, ult) => veredictoDe(cuando(sem), ej, f, i, v, meta, ult);
export const decisionFila = (ej, f, i, sem, v, meta, ult) => decisionDe(cuando(sem), ej, f, i, v, meta, ult);
const subidasDelDia = (d, sem) => subidasDe(cuando(sem), d);
// 🔁 Qué hacer en la siguiente serie de hoy (src/decision-gym.js siguienteSerie)
// ⚡ ¿La sesión de esa fila cae en el minicut? (en descarga manda la descarga)
const enMiniDia = (f, sem) => { const x = buscarFila(f.id, sem); return !!x && !esDescarga(sem, e()) && diaEnMini(x.d, sem, e()); };
export function siguienteDeFila(ej, f, reg, sem) {
  if (!ej || ej.calentamiento || sem !== semanaActual()) return null;
  return siguienteSerie({ fila: f, reg, paso: pasoDe(ej, (reg && reg.unidad) || 'kg'), corporal: esCorporal(ej), mini: enMiniDia(f, sem) });
}

const DIAS_CORTOS = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
// Días de entrenamiento en orden de la semana (los que no tienen día asignado al final)
// rutina: la de la semana que se ve (src/rutina-versiones.js); sin ella, la de ahora
export const diasEnOrden = (rutina = e().rutina) => rutina.filter((d) => d.id !== 'core').sort((a, b) => (a.diaSemana || 99) - (b.diaSemana || 99));
// Variante de un registro: la de la tarjeta en esa semana (core: clave con "@día")
const sufijoDe = (clave) => (clave.includes('@') ? clave.slice(clave.indexOf('@')) : '');
const filtroEn = (ej, sem, sufijo = '') => (tieneVariantes(ej) ? { ej, v: varianteEn(ej, registros(sem), sufijo) } : null);
// Los ejercicios con el mismo nombre (pierna A y B) comparten variantes
const ejPorId = (id) => { const d = diaDeEjercicio(e(), id); return d ? d.ejercicios.find((x) => x.id === id) : undefined; };
const mismos = (nombre) => rutinaConExtras(e()).flatMap((d) => d.ejercicios).filter((x) => x.nombre === nombre);
// El tope es de la máquina: el mismo nombre (Pierna A y B) guarda el mismo número. Un peso sin reps que lo pase baja al tope.
function guardarTopeEn(ej, valor, unidad = 'kg') {
  const cfg = (e().config.topesMaquina ??= {});
  for (const x of mismos(ej.nombre)) {
    if (valor == null) delete cfg[x.id];
    else cfg[x.id] = valor > 0 && unidad === 'discos' ? { peso: valor, unidad } : valor;
  }
  if (!(valor > 0)) return;
  const sem = registros(semanaVista);
  for (const x of mismos(ej.nombre)) for (const f of x.filas || []) {
    const reg = sem[f.id];
    if (!reg || repsDe(reg.reps).length || (reg.unidad || unidad) !== unidad) continue;
    const p = numero(reg.peso);
    if (p != null && p > valor + 0.01) {
      reg.peso = String(valor).replace('.', ',');
      if (!reg.unidad) reg.unidad = unidad;
    }
  }
}
// Al anotar, el registro queda con la variante elegida
function marcarVariante(clave, sem = semanaVista) {
  const info = buscarFila(clave, sem);
  if (!info || !tieneVariantes(info.ej)) return;
  const v = varianteEn(info.ej, registros(sem), sufijoDe(clave));
  (registros(sem)[clave] ??= {}).variante = v;
}
// Peso corporal del día de ese entreno (el último anotado hasta ese día, nunca uno futuro): es el peso de las paralelas
// y dominadas del calentamiento. null si nunca lo has anotado
function pesoDelDia(clave, sem) {
  const info = buscarFila(clave);
  if (!info) return null;
  const d = clave.includes('@') ? buscarDia(e(), clave.split('@')[1]) : info.d;
  const dia = d && d.diaSemana ? sumarDias(lunesDe(sem), d.diaSemana - 1) : iso(), hasta = dia < iso() ? dia : iso();
  const lista = pesosCorporales(e().dias).filter((x) => x.fecha <= hasta);
  return lista.length ? lista[lista.length - 1].peso : null;
}
const kgCorporal = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

// ---------- Fuerza: última subida, estancado, récord e historial (1RM estimado del top set) ----------
const rm = (n) => formatoPeso(Math.round(n * 2) / 2);
const porcentaje = (c) => (c >= 0 ? '+' : '−') + (Math.round(Math.abs(c) * 1000) / 10).toLocaleString('es-CO') + ' %';
// Partidos por semana en las últimas 4 (para no confundir el cansancio del fútbol con falta de esfuerzo)
function partidosSemana() {
  const n = Math.min(4, semanaActual()), desde = lunesDe(Math.max(1, semanaActual() - 3));
  return Math.round((partidos(e()).filter((p) => p.fecha >= desde).length / n) * 2) / 2;
}
const consejo = (ej, semanas) => consejoEstancado(semanas, { pierna: PIERNAS.includes(ej.musculo), partidosSemana: partidosSemana() });
// La última reserva anotada en la fila i del ejercicio (hasta esa semana)
function rirReciente(ej, i, sem, v = varianteActual(ej)) {
  const f = ej.filas[i];
  for (let s = sem; f && s >= 1; s--) {
    const r = registrosDeFila(e().semanas[s], f).reverse().find((x) => x.rir != null && (v == null || varianteDe(x, ej) === v));
    if (r) return r.rir;
  }
  return null;
}

// Historial de un ejercicio para el gráfico y su tabla (HistorialEjercicio en react/pantallas/GymDia.tsx); null con menos de 2 semanas
// i: la fila (0 = top set, 1 = back-off). semanas: la semana de cada punto (0 = antes de la app), para filtrar
function datosHistorial(ej, sem, v = varianteActual(ej), i = 0) {
  const hist = historial(e().semanas, rutinaConExtras(e()), ej, i, sem, v);
  if (hist.length < 2) return null;
  const u = hist[0].unidad, recs = new Set(records(hist).map((p) => p.semana));
  const etiqueta = (p) => (p.semana ? 'S' + p.semana : 'Antes');
  const puntos = hist.map((p) => ({ etiqueta: etiqueta(p), v: Math.round(p.rm * 10) / 10,
    tip: (p.semana ? 'Semana ' + p.semana : 'Antes de la app') + ': ' + formatoPeso(p.peso) + ' ' + u + ' × ' + p.reps + ' → 1RM est. ' + rm(p.rm) + (recs.has(p.semana) ? ' 🏆 récord' : '') }));
  return { puntos, semanas: hist.map((p) => p.semana), filas: hist.slice().reverse().map((p) => [etiqueta(p), formatoPeso(p.peso) + ' ' + u, p.reps, rm(p.rm), recs.has(p.semana) ? '🏆' : '']) };
}

// Lo anotado de un ejercicio en una línea ("41 kg × 5 · 40 kg × 12 11"); sin nada anotado, el esquema y la meta de hoy
function resumenEj(ej, sem, sufijo = '') {
  const regs = registros(sem);
  let hechas = 0, plan = 0;
  const partes = ej.filas.map((f) => {
    const reg = regs[f.id + sufijo] || {}, est = estadoFila(filaDe(f, sem, e()), reg), reps = repsDe(reg.reps), p = numero(reg.peso);
    hechas += est.hechas; plan += est.plan;
    return reps.length ? (p != null ? formatoPeso(p) + ' ' + (reg.unidad || 'kg') + ' × ' : '') + reps.join(' ') : '';
  }).filter(Boolean);
  if (partes.length) return { hechas, plan, texto: partes.join(' · ') };
  const f = ej.filas[0], meta = f && metaDe(f, ultimoRegistro(sinDescargas(e().semanas, e()), f, sem, filtroEn(ej, sem, sufijo), rutinaConExtras(e())), sem);
  const puestos = ej.filas.map((x) => {
    const reg = regs[x.id + sufijo] || {}, p = numero(reg.peso);
    if (p == null || repsDe(reg.reps).length) return '';
    const ultX = ultimoRegistro(e().semanas, x, sem, filtroEn(ej, sem, sufijo), rutinaConExtras(e()));
    return formatoPeso(p) + ' ' + unidadParaHoja(reg, ultX, null);
  }).filter(Boolean);
  const hoy = puestos.length ? puestos.join(' · ') : (meta ? 'hoy ' + meta.texto + (meta.sube ? ' ⬆' : '') : '');
  return { hechas, plan, sube: !!(meta && meta.sube && !ej.calentamiento), texto: ej.filas.map((x) => x.esquema + (x.unidad === 's' ? ' seg' : '')).join(' · ') + (hoy ? ' · ' + hoy : '') };
}

// Biserie: los dos ejercicios en una tarjeta (A1 y A2), cada uno con su peso, y una ronda que anota los dos y arranca el descanso
// Series hechas y planeadas de todo el ejercicio, y la fila donde va la próxima serie (top, back-off…)
function avanceEj(ej, sem) {
  const regs = registros(sem), est = ej.filas.map((f) => estadoFila(filaDe(f, sem, e()), regs[f.id] || {}));
  return { hechas: est.reduce((s, x) => s + x.hechas, 0), plan: est.reduce((s, x) => s + x.plan, 0),
    fila: ej.filas[est.findIndex((x) => x.hechas < x.plan)] || null };
}

// Peso planeado del primer top set del día: lo escrito hoy, si no lo sugerido
function pesoPlaneado(d, sem) {
  const ej = d.ejercicios.find((x) => !x.calentamiento), f = ej && ej.filas[0];
  if (!f) return null;
  const reg = registros(sem)[f.id], ult = ultimoRegistro(sinDescargas(e().semanas, e()), f, sem, filtroEn(ej, sem), rutinaConExtras(e())), sug = pesoDeHoy(f, ej, sem);
  const peso = numero(reg && reg.peso) ?? (sug && sug.peso);
  return peso ? { peso, unidad: unidadParaHoja(reg || {}, ult, sug), nombre: ej.nombre } : null;
}

// "pierna" abre "calentamiento-pierna"; también vale el id de cualquier sesión
export const sesionCalentamiento = (d) => (e().sesiones.some((s) => s.id === 'calentamiento-' + d.calentamiento) ? 'calentamiento-' + d.calentamiento : d.calentamiento);
// Sesiones extra junto al calentamiento: las elegidas en Editar, o las de siempre si el día nunca se editó
export const extrasCalentamiento = (d) => d.extras || (d.calentamiento === 'pierna' ? ['prevencion-futbol', 'rodilla', 'tobillo', 'lazo'] : ['hombro-codo', 'lazo']);

// ---------- Cardio: cómo se hizo (se guarda por semana y día: "cardio@d3") ----------

function ultimoCardio(d, sem) {
  for (let s = sem - 1; s >= 1; s--) { const c = e().semanas[s] && e().semanas[s][claveCardio(d)]; if (hayCardio(c)) return { ...c, semana: s }; }
  return null;
}
const planCardio = () => e().config.cardioPlan ?? CARDIO;

// Resumen del día en texto, para pegar en WhatsApp, notas o la hoja
export function textoDia(d, sem, estado = e()) {
  const regs = estado.semanas[sem] || {}, lunes = lunesDe(sem);
  const lineaFila = (f, clave) => {
    const reg = regs[clave] || {}, est = estadoFila(filaDe(f, sem, estado), reg), reps = repsDe(reg.reps);
    const peso = String(reg.peso || '').trim(), unidad = reg.unidad || 'kg';
    const marca = est.color === 'sube' && !esDescarga(sem, estado) && !diaEnMini(d, sem, estado) ? ' ⬆ sube peso' : est.color === 'completo' ? ' ✅' : est.color === 'falta' ? ' ⏳ ' + est.hechas + '/' + est.plan : '';
    const datos = reps.length ? (peso ? peso + ' ' + unidad + ' × ' : '') + reps.join(' · ') : '—';
    return '  ' + (f.tipo === 'Series' ? '' : f.tipo + ' ') + f.esquema + ': ' + datos + marca;
  };
  const bloque = (ej, sufijo = '') => nombreConVariante(ej, varianteEn(ej, regs, sufijo)) + ' · ' + ej.musculo + '\n' + ej.filas.map((f) => lineaFila(f, f.id + sufijo)).join('\n');
  const r = resumenSemana(rutinaDe([d], sem, estado), regs), tiempos = lineaTiempos(tiemposDia(d, sem, estado)), lineas = [
    '🏋️ ' + (d.diaSemana ? DIAS_CORTOS[d.diaSemana] + ' · ' : '') + d.nombre + ' — Semana ' + sem + ' (' + fechaCorta(lunes) + ' – ' + fechaCorta(sumarDias(lunes, 6)) + ')',
    'Series: ' + r.hechas + '/' + r.plan, ...(esDescarga(sem, estado) ? [origenDescarga(sem, estado) === 'descanso' ? '🛌 Semana de descanso (descarga sin ir al gym)' : '🔻 Semana de descarga: la mitad de las series, mismo peso'] : diaEnMini(d, sem, estado) ? ['⚡ Minicut: un tercio menos de series, mismo peso'] : []), ...(tiempos ? [tiempos] : []), '', ...d.ejercicios.map((ej) => bloque(ej)),
  ];
  // Core: solo lo anotado ese día
  const core = estado.rutina.find((x) => x.id === 'core'), sufijo = '@' + d.id;
  const coreHecho = core ? core.ejercicios.filter((ej) => ej.filas.some((f) => repsDe((regs[f.id + sufijo] || {}).reps).length)) : [];
  if (coreHecho.length) lineas.push('', '💪 Core', ...coreHecho.map((ej) => bloque(ej, sufijo)));
  if (d.cardio) {
    const c = regs[claveCardio(d)] || {};
    lineas.push('', '🏃 ' + d.cardio + ': ' + (textoCardio(c) || '—') + (c.nota ? ' (' + c.nota + ')' : ''));
  }
  return lineas.join('\n');
}

// 🚦 Cómo llegas hoy y cuánto tiempo tienes (src/entreno-hoy.js): dias[hoy].listo = { sueno, energia, min }
export const listoHoy = () => (e().dias[iso()] || {}).listo || {};
// ⏱ Versión corta: los ejercicios que hoy no caben en los minutos elegidos (solo en la semana actual)
// cortoHoy: el plan entero ({ fuera, menos, minutos, total }) o null sin límite de tiempo
export function cortoHoy(d, sem) {
  const min = listoHoy().min;
  if (!min || sem !== semanaActual() || !d || d.id === 'core') return null;
  return planCorto(gruposDia(d.ejercicios.map((ej) => ejDe(ej, sem, e()))), min, registros(sem));
}
export const fueraHoy = (d, sem) => new Set((cortoHoy(d, sem) || { fuera: [] }).fuera);
function ejActual(d, sem) {
  if (sem !== semanaActual()) return null;
  const fuera = fueraHoy(d, sem), libre = (ej) => !saltados.has(ej.id) && !fuera.has(ej.id);
  const ult = d.ejercicios.find((ej) => ej.id === ultimoEj), falta = (ej) => avanceEj(ej, sem).fila;
  return ((ult && falta(ult) && !saltados.has(ult.id) ? ult : d.ejercicios.find((ej) => falta(ej) && libre(ej)) || d.ejercicios.find((ej) => falta(ej) && !fuera.has(ej.id)) || d.ejercicios.find(falta)) || {}).id || null;
}
// Lo que hace la vista del día al pintarse: marca el ejercicio en el que vas y, si toca, pide bajar hasta él
function prepararDia(d, sem) {
  actualId = ejActual(d, sem);
  if (enfocar && actualId) { enfocar = false; return true; }
  return false;
}
function irAlActual() {
  const a = document.querySelector('[data-actual]');
  if (!a) return;
  a.scrollIntoView({ block: 'start', behavior: 'smooth' });
  const campo = a.querySelector('[data-serie]');
  if (campo) campo.focus({ preventScroll: true });
}

// La semana y la pestaña que se ven (al abrir: la semana actual y el día de hoy, o el resumen)
// Si la app se quedó abierta y cambió el día, pasa a la semana y al día de hoy; no mueve a quien mira una semana vieja a
// propósito ni a quien sigue entrenando después de medianoche
let vistaEl = null, eraActual = null;
function prepararGym() {
  const actual = semanaActual(), hoy = iso();
  if (vistaEl && vistaEl !== hoy && !entrenoDeAyer() && (semanaVista == null || semanaVista === eraActual)) { semanaVista = actual; diaVista = null; manual = {}; }
  if (!entrenoDeAyer()) { vistaEl = hoy; eraActual = actual; }
  if (semanaVista == null || semanaVista > actual) semanaVista = actual;
  if (diaVista == null || diaVista === 'core') diaVista = (diaDeHoy() || {}).id || 'resumen';
  return actual;
}
// Lo que necesita la pantalla de React (src/react/pantallas/Gym.tsx): lo que se ve y los cálculos que comparte con esta
export const piezasGym = {
  ver: () => ({ actual: prepararGym(), semana: semanaVista, dia: diaVista, editandoObjetivos, fuerzaEj }),
  DIAS_CORTOS, rirReciente, consejo, rm, porcentaje, datosHistorial,
  // El día: en qué ejercicio vas y qué está abierto (prepararDia dice si hay que bajar al ejercicio en el que vas)
  pesoDeHoy, metaVista, prepararDia, irAlActual, estaAbierto, verDia: () => ({ ultimoEj, actualId }), verFoco: () => ({ verTodo, elegido }), filtroEn, sufijoDe, pesoDelDia, kgCorporal, sugerir, rirSerie: (id) => rirSerie[id], rirPorAnotar: (id) => rirPorAnotar[id], decisionFila, siguienteDeFila,
  resumenEj, avanceEj, ultimoCardio, planCardio, pesoPlaneado, fueraHoy, cortoHoy, listoHoy, metaDe, livianoHoy, subidasDelDia,
};

// ---------- ⏱ Contador del entreno de hoy: { dia, inicio, fin? } en el día de hoy (dias[fecha].entreno) ----------
// Uno que empezó ayer y sigue en marcha después de medianoche queda en su día: no se parte en dos
const entrenoDeAyer = () => { const x = (e().dias[iso()] || {}).entreno ? null : (e().dias[sumarDias(iso(), -1)] || {}).entreno; return x && x.inicio && !x.fin && !entrenoQuieto(x) ? x : null; };
export const entrenoHoy = () => (e().dias[iso()] || {}).entreno || entrenoDeAyer();
const ponerEntreno = (x) => { diaDe(entrenoDeAyer() ? sumarDias(iso(), -1) : iso()).entreno = x; };
export const minutosEntreno = (x, ahora = Date.now()) => Math.max(0, Math.round(((x.fin || ahora) - x.inicio) / 60000));
// Los minutos de fuerza de hoy sin el rato del cardio (para los avisos)
const fuerzaHoy = (x) => { const d = buscarDia(e(), x.dia), t = d && tiemposDia(d, semanaActual(), e()).fuerza; return t ? t.min : minutosEntreno(x); };
// Si pasan 90 minutos sin anotar nada, el entreno se da por terminado 5 minutos después de la última serie
export const ENTRENO_QUIETO = 90 * 60000;
export const entrenoQuieto = (x, ahora = Date.now()) => !!(x && !x.fin && ahora - (x.ultimo || x.inicio) > ENTRENO_QUIETO);
// 🤕 Molestias: dias[fecha].molestias = { nombre del ejercicio: 1 (leve) | 2 (fuerte) }
export const zonaMolestiaHoy = (nombre) => (((e().dias[iso()] || {}).molestiaZona) || {})[nombre] || '';
export { articulacionesDe };
export const molestiaHoy = (nombre) => (((e().dias[iso()] || {}).molestias) || {})[nombre] || 0;
// La más reciente de los últimos 14 días (sin contar hoy): { dias, nivel }
export function molestiaReciente(nombre, hoy = iso()) {
  for (let k = 1; k <= 14; k++) { const n = (((e().dias[sumarDias(hoy, -k)] || {}).molestias) || {})[nombre]; if (n) return { dias: k, nivel: n }; }
  return null;
}
export const estaSaltado = (id) => saltados.has(id);

// ＋ Día extra de otra fecha: ya pasó, así que anotarlo no arranca el contador de hoy, ni el descanso, ni pone horas
const extraAtrasado = (id, d) => { const x = id.includes('@') ? buscarDia(e(), id.split('@')[1]) : d, en = entrenoHoy(); return !!(x && x.extra && x.fecha !== iso() && !(en && en.dia === x.id)); };
// deshacer: con él, el aviso trae el botón Deshacer. Devuelve si ya avisó algo (récord, completo…)
function cambiarReps(id, texto, silencio = false, sem = semanaVista, deshacer = null) {
  let aviso = false;
  const decir = (m) => { aviso = true; toast(m, deshacer); };
  marcarVariante(id, sem);
  const info = buscarFila(id, sem), reg = (registros(sem)[id] ??= {}), i = info.ej.filas.indexOf(info.f), filtro = filtroEn(info.ej, sem, sufijoDe(id));
  const esRecord = () => records(historial(e().semanas, rutinaConExtras(e()), info.ej, i, sem, filtro ? filtro.v : null)).some((p) => p.semana === sem);
  const antes = repsDe(reg.reps).length, eraRecord = esRecord(), series = filaDe(info.f, sem, e()).series, enVivo = !silencio && sem === semanaActual() && !extraAtrasado(id, info.d);
  reg.reps = texto.replace(/\s+/g, ' ').trim(); // siempre texto
  if (reg.rirs) recortarRirs(reg);
  // Calentamiento con peso corporal: sin peso escrito, se anota el tuyo de ese día
  // 🤸 Igual con cualquier ejercicio de peso corporal (src/gym.js esCorporal)
  if ((info.ej.calentamiento || esCorporal(info.ej)) && !String(reg.peso || '').trim() && repsDe(reg.reps).length) { const c = pesoDelDia(id, sem); if (c) { reg.peso = kgCorporal(c); reg.unidad = 'kg'; } }
  const ahora = repsDe(reg.reps).length;
  // 📸 Con la primera serie de hoy se guarda lo recomendado (reg.meta) para comparar lo hecho con lo sugerido
  if (!antes && ahora && !reg.meta && sem === semanaActual() && !info.ej.calentamiento) {
    try {
      const u = ultimoRegistro(sinDescargas(e().semanas, e()), info.f, sem, filtro, rutinaConExtras(e(), sem));
      const foto = fotoDecision(decisionFila(info.ej, info.f, i, sem, filtro ? filtro.v : null, metaDe(info.f, u, sem), u));
      if (foto) reg.meta = foto;
    } catch { /* sin foto no pasa nada */ }
  }
  if (!ahora) delete reg.meta;
  // ⏱ La hora de cada serie nueva (solo en vivo, en la semana actual): con ella se sabe cuánto tomó cada ejercicio
  // En el anotar rápido (silencio) no se inventa la hora: fue un entreno que ya pasó, no uno que empieza ahora
  const horas = anotarHoras(reg.horas, antes, ahora, enVivo ? Date.now() : null);
  if (horas) reg.horas = horas; else delete reg.horas;
  // La primera serie hereda discos de la última vez. Un kg dejado por la hoja, sin reps, no lo pisa.
  if (!reg.unidadElegida && !antes) {
    const uUlt = ultimoRegistro(e().semanas, info.f, sem, filtro, rutinaConExtras(e()));
    reg.unidad = unidadParaHoja({ peso: reg.peso, unidad: reg.unidad, reps: '' }, uUlt, null);
  } else if (!reg.unidad) {
    const uUlt = ultimoRegistro(e().semanas, info.f, sem, filtro, rutinaConExtras(e()));
    reg.unidad = (uUlt && uUlt.unidad) || 'kg';
  }
  // Descanso automático al sumar una serie (si aún faltan). En una biserie lo arranca la ronda, después de los dos
  if (ahora > antes) {
    ultimoEj = info.ej.id;
    saltados.delete(info.ej.id);
    // El contador del entreno arranca solo con la primera serie de hoy (en la semana actual); una anotación suelta
    // horas antes no lo estira (gym.js anotarEnEntreno)
    // (el core se anota al final del entreno del día: suma a ese contador)
    if (enVivo) {
      const x = entrenoHoy(), dia = x && info.d.id === 'core' ? x.dia : info.d.id;
      if (!x || x.dia === dia) ponerEntreno(anotarEnEntreno(x, dia));
    }
    // Al cerrar el plan pasa al siguiente. Una serie de más se queda en este ejercicio.
    if (!silencio && ahora <= series && !avanceEj(info.ej, sem).fila) { enfocar = true; elegido = null; }
  }
  const descarga = esDescarga(sem, e());
  // 🏋️ Al tope de la máquina el reloj usa el descanso del plan B (15 s menos). El anotar rápido no arranca el reloj.
  let descanso = info.f.descanso, enTopeMaquina = false;
  if (!silencio && sem === semanaActual() && !info.ej.calentamiento) {
    try {
      const uTop = ultimoRegistro(sinDescargas(e().semanas, e()), info.f, sem, filtro, rutinaConExtras(e(), sem));
      const metaTop = metaDe(info.f, uTop, sem);
      if (metaTop && metaTop.topeMaquina && metaTop.topeMaquina.descanso) descanso = metaTop.topeMaquina.descanso;
      const tope = topeDe(info.ej, (e().config && e().config.topesMaquina) || {}, reg.unidad || 'kg'), pTop = numero(reg.peso);
      enTopeMaquina = tope != null && pTop != null && pTop + 0.01 >= tope;
    } catch { /* sigue el descanso de la fila */ }
  }
  if (!silencio && !extraAtrasado(id, info.d) && ahora > antes && ahora !== series && !enBiserie(info.d.ejercicios, info.ej)) iniciar('descanso', descanso, info.ej.nombre);
  if (!silencio && ahora > antes && !eraRecord && esRecord()) decir('🏆 ¡Récord en ' + nombreConVariante(info.ej, filtro && filtro.v) + '! Tu mejor 1RM estimado');
  else if (!silencio && ahora > series && ahora > antes) decir('＋ Serie de más: entra en el volumen y en la decisión');
  else if (!silencio && ahora >= series && ahora > antes) decir(descarga ? '🔻 ' + info.ej.nombre + ' listo: en descarga, con esto basta' : enTopeMaquina ? '🏋️ Tope de la máquina: la próxima, el mismo peso y otra forma de avanzar' : enMiniDia(info.f, sem) && !info.ej.calentamiento ? '⚡ ' + info.ej.nombre + ' listo: en el minicut, con esto basta' : estadoFila(info.f, reg).color === 'sube' && !info.ej.calentamiento ? '⬆ ¡Tope del rango! Sube peso la próxima semana' : '✓ ' + info.ej.nombre + ' completo');
  guardar();
  return aviso;
}

// ✍️ Anotar series, venga de donde venga (＋ Serie, la ronda de la biserie o la hoja 🏋️): pone el peso (src/anotar-serie.js),
// suma las reps y guarda «Te quedaban». reps: las nuevas en texto («10 9»). rirs: uno por serie nueva (sin él, se elige después).
// pedido y unidad: los de la casilla de la hoja. desdeCero: cambia lo que había en vez de sumar.
// Devuelve cuántas había (antes) y si el peso bajó al máximo de la máquina (alTope)
function anotarSeries(id, reps, { sem = semanaVista, pedido = null, unidad = '', rirs = null, silencio = false, desdeCero = false, deshacer = null } = {}) {
  marcarVariante(id, sem);
  const { ej, f } = buscarFila(id, sem), reg = (registros(sem)[id] ??= {}), filtro = filtroEn(ej, sem, sufijoDe(id)), antes = desdeCero ? 0 : repsDe(reg.reps).length;
  if (pedido != null && !reg.unidad) reg.unidad = unidadPedida(unidad) || 'kg';
  const sug = pesoDeHoy(f, ej, sem, filtro), u = unidadParaHoja(reg, ultimoRegistro(e().semanas, f, sem, filtro, rutinaConExtras(e())), sug);
  const { peso, alTope } = pesoAlAnotar({ reg, pedido, sugerido: sug && sug.peso, tope: topeDe(ej, (e().config && e().config.topesMaquina) || {}, u), propio: !!ej.calentamiento || esCorporal(ej) });
  if (peso != null) reg.peso = peso;
  const aviso = cambiarReps(id, ((antes ? String(reg.reps).trim() + ' ' : '') + reps).trim(), silencio, sem, deshacer);
  if (rirs) {
    for (let i = antes; i < repsDe(reg.reps).length; i++) ponerRir(reg, rirs[i - antes], i);
    guardar();
  }
  if (alTope) toast('🏋️ Quedó en ' + peso + ' ' + (reg.unidad || 'kg') + ': es el máximo de la máquina', deshacer);
  return { antes, alTope, aviso: aviso || alTope };
}

// Si la serie nueva (escrita a mano o en una ronda) quedó sin reserva, se avisa. «＋ Serie» no llega aquí: la pide antes.
function avisarRirVacio(id, antes) {
  const info = buscarFila(id);
  if (!info || info.f.unidad === 's') return;
  const reg = registros(semanaVista)[id];
  if (!reg) return;
  const n = repsDe(reg.reps).length;
  for (let i = antes; i < n; i++) if (rirDeSerie(reg, i) == null) { toast('Elige cuántas te quedaban'); return; }
}

// ↩ Foto de una fila (y del entreno) para poder deshacer lo último que se anotó, corrigió o borró en ella
function fotoFila(id) {
  const sem = semanaVista, regs = registros(sem), antes = regs[id] ? JSON.stringify(regs[id]) : null, info = buscarFila(id, sem), activo = e().activo;
  const fecha = entrenoDeAyer() ? sumarDias(iso(), -1) : iso(), entreno = JSON.stringify((e().dias[fecha] || {}).entreno || null), foco = elegido;
  // volver.peso: el peso que quedó al guardar. Si después lo cambiaste, ese cambio es tuyo y se respeta
  const volver = () => {
    const ahora = registros(sem), ya = ahora[id] || {}, suyo = volver.peso !== undefined && ya.peso !== volver.peso ? { peso: ya.peso, unidad: ya.unidad } : null;
    if (antes) ahora[id] = JSON.parse(antes); else delete ahora[id];
    if (suyo) Object.assign((ahora[id] ??= {}), suyo);
    const x = JSON.parse(entreno);
    if (x) diaDe(fecha).entreno = x; else if (e().dias[fecha]) delete e().dias[fecha].entreno;
    // El descanso que arrancó esa serie sobra
    if (e().activo && e().activo !== activo && e().activo.tipo === 'descanso') detener();
    ultimoEj = info.ej.id; elegido = foco;
    guardar();
    toast('↩ Listo, quedó como antes');
  };
  return volver;
}
// Un segundo toque seguido (dedo nervioso) no anota otra serie
let ultimoToque = 0;
const TOQUE_DOBLE = 700;

function elegirVariante(id, v, sufijo = '') {
  const ej = ejPorId(id);
  if (!ej || !tieneVariantes(ej) || !ej.variantes.includes(v)) return;
  const regs = registros(semanaVista), antes = varianteEn(ej, regs, sufijo);
  if (semanaVista === semanaActual()) for (const x of mismos(ej.nombre)) x.variante = v;
  let movidos = 0;
  for (const f of ej.filas) {
    const r = regs[f.id + sufijo];
    if (r && (r.variante || r.reps || r.peso)) { if (repsDe(r.reps).length && antes !== v) movidos++; r.variante = v; }
  }
  guardar();
  if (movidos) toast('Lo anotado en la semana ' + semanaVista + ' quedó como ' + v);
}

const unidadPedida = (v) => (v === 'discos' ? 'discos' : v === 'kg' ? 'kg' : '');
const elegidaDe = (v) => v === true || v === 1 || v === '1';
// Escribe kg o discos. Si la elegiste a mano, se queda. Si no, la hoja puede corregir el kg que dejó sola.
function ponerUnidad(reg, unidad, elegida) {
  const u = unidadPedida(unidad);
  if (!u) {
    if (!reg.unidad) { reg.unidad = 'kg'; return true; }
    return false;
  }
  if (elegidaDe(elegida)) {
    const cambio = reg.unidad !== u || !reg.unidadElegida;
    reg.unidad = u;
    reg.unidadElegida = 1;
    return cambio;
  }
  if (reg.unidadElegida || reg.unidad === u) return false;
  reg.unidad = u;
  return true;
}

const musculoConocido = (texto) => e().rutina.flatMap((x) => x.ejercicios.map((ej) => ej.musculo)).find((m) => m && texto && m.toLowerCase() === texto.toLowerCase());
// ＋ Día extra: «press banca 4×6-8 pecho» → un ejercicio sin id (src/dia-extra.js se lo pone), o null. Si ya tienes uno con ese
// nombre se usa el suyo (y su músculo), para que siga el mismo historial
export function ejDeLinea(texto) {
  const linea = lineaDeEjercicio(texto);
  if (!linea) return null;
  const mio = e().rutina.flatMap((d) => d.ejercicios).find((x) => x.nombre.toLowerCase() === linea.nombre.toLowerCase());
  const musculo = musculoConocido(linea.musculo) || (linea.musculo ? linea.musculo.charAt(0).toUpperCase() + linea.musculo.slice(1) : mio ? mio.musculo : 'Otro');
  try {
    const filas = filasDeEsquema(linea.esquema, musculo === 'Core' ? DESCANSOS.Core : DESCANSOS.Series);
    return mio ? { ...mio, filas } : { nombre: linea.nombre, musculo, nota: '', filas };
  } catch { return null; }
}
const abrirDia = (id) => { diaVista = id; enfocar = true; manual = {}; saltados.clear(); verTodo = false; elegido = null; };
const deJson = (texto) => { try { return JSON.parse(texto || 'null'); } catch { return null; } };

registrar({
  // ＋ Día extra (src/dia-extra.js): crearlo, cambiar sus ejercicios y quitarlo
  'extra-crear'({ fecha, de, nombre, ejercicios }) {
    if (fecha > iso()) return;
    const x = crearExtra(e(), fecha, { de, nombre, ejercicios: deJson(ejercicios) || [] });
    if (!x) { toast(extraDe(e(), fecha) ? 'Ese día ya tiene un extra' : 'Elige al menos un ejercicio'); return; }
    semanaVista = semanaDe(fecha); abrirDia(x.id);
    guardar();
    toast('＋ ' + x.nombre + ': solo para ' + (fecha === iso() ? 'hoy' : 'el ' + fechaCorta(fecha)));
  },
  'extra-agregar'({ fecha, ejercicio }) {
    const x = extraDe(e(), fecha), ej = deJson(ejercicio);
    if (!x || !ej) return;
    if (x.ejercicios.some((y) => y.nombre === ej.nombre)) { toast('Ya está en este día'); return; }
    agregarAExtra(e(), x, ej);
    guardar(); toast('＋ ' + ej.nombre);
  },
  'extra-quitar-ej'({ fecha, ej: id }) {
    const x = extraDe(e(), fecha), ej = x && x.ejercicios.find((y) => y.id === id), volver = x && quitarDeExtra(x, id);
    if (!volver) return;
    guardar(); toast('Quitado: ' + ej.nombre, () => { volver(); guardar(); });
  },
  'extra-quitar'({ fecha }) {
    const x = extraDe(e(), fecha), volver = quitarExtra(e(), fecha);
    if (!volver) return;
    abrirDia('resumen');
    guardar(); window.scrollTo(0, 0);
    toast('Quitado el día extra: ' + x.nombre, () => { volver(); abrirDia(x.id); guardar(); });
  },
  'ir-dia'({ dia }) { diaVista = dia; enfocar = true; manual = {}; saltados.clear(); verTodo = false; elegido = null; if (location.hash !== '#gym') location.hash = '#gym'; else repintar(); window.scrollTo(0, 0); },
  semana(ds, el) { semanaVista = Number(el.value); manual = {}; repintar(); },
  // Abrir o plegar la tarjeta de un ejercicio (la pantalla no se mueve: main.js deja quieta la tarjeta tocada)
  'gym-plegar'({ clave, abierto }) { manual[clave] = abierto !== '1'; repintar(); },
  'abrir-gym'({ p }) { diaVista = p; },
  'gym-objetivos'() { editandoObjetivos = !editandoObjetivos; repintar(); },
  // Aprender o Directo. Solo el admin y diegozvanegas@gmail.com. Queda en config y viaja con la nube.
  'gym-modo'({ v }) {
    if (!puedeElegirModo(miRol(), correoSesion())) return;
    if (v !== 'aprender' && v !== 'directo') return;
    e().config.gymModo = v;
    guardar();
  },
  // 🛡️🌱🚀 Nivel de un músculo (o de varios, separados por coma): su rango sale del de siempre (src/revision-gym.js)
  'gym-nivel'({ ms, n }) {
    const obj = e().config.objetivos;
    for (const m of String(ms || '').split(',').filter(Boolean)) obj[m] = rangoNivel(baseDe(m), n);
    guardar();
  },
  'gym-objetivo'({ m, k }, el) {
    const obj = e().config.objetivos, actual = [...(obj[m] || obj._ || [10, 20])];
    actual[Number(k)] = Math.min(99, Math.max(0, Math.round(Number(el.value) || 0)));
    // Que el mínimo no quede por encima del máximo
    if (actual[0] > actual[1]) actual[Number(k) === 0 ? 1 : 0] = actual[Number(k)];
    obj[m] = actual;
    guardar();
  },
  cardio({ dia, k }, el) {
    const d = buscarDia(e(), dia), c = (registros(semanaVista)[claveCardio(d)] ??= {});
    if (k === 'nota') c.nota = el.value.trim();
    else {
      const n = Number(String(el.value).replace(',', '.'));
      if (el.value === '' || !(n >= 0)) delete c[k]; else c[k] = n;
    }
    guardar();
  },
  // ⏱ Cronómetro del cardio, aparte del de fuerza: al empezarlo se cierra el de fuerza de ese día (la fuerza no
  // suma el tiempo del cardio); al terminarlo pone los minutos, que se pueden corregir en "Minutos"
  'cardio-empezar'({ dia }) {
    const d = buscarDia(e(), dia), c = (registros(semanaVista)[claveCardio(d)] ??= {}), x = entrenoHoy();
    c.inicio = Date.now(); delete c.fin;
    const cerro = x && !x.fin && x.dia === dia;
    if (cerro) x.fin = c.inicio;
    guardar();
    toast(cerro ? '⏱ Fuerza: ' + fuerzaHoy(x) + ' min. Arranca el cardio' : '🏃 Cardio en marcha');
  },
  'cardio-terminar'({ dia }) {
    const d = buscarDia(e(), dia), c = registros(semanaVista)[claveCardio(d)];
    if (!c || !c.inicio || c.fin) return;
    c.fin = Date.now(); c.min = Math.max(1, Math.round((c.fin - c.inicio) / 60000));
    guardar();
    toast('✓ Cardio de ' + c.min + ' min');
  },
  'cardio-seguir'({ dia }) {
    const d = buscarDia(e(), dia), c = registros(semanaVista)[claveCardio(d)];
    if (!c || !c.fin) return;
    delete c.fin; delete c.min;
    // Igual que al empezarlo: la fuerza de ese día que esté corriendo se cierra
    const x = entrenoHoy();
    if (x && !x.fin && x.dia === dia) x.fin = Date.now();
    guardar(); toast('🏃 Cardio en marcha');
  },
  'cardio-repetir'({ dia }) {
    const d = buscarDia(e(), dia), ult = ultimoCardio(d, semanaVista);
    if (!ult) return;
    const { semana, nota, inicio, fin, ...datos } = ult; // el cronómetro de esa vez no se copia
    registros(semanaVista)[claveCardio(d)] = { ...datos };
    guardar();
    toast('🏃 Cardio igual que la semana ' + semana);
  },
  async 'gym-imagen'({ dia }) {
    const d = buscarDia(e(), dia);
    if (!d) return;
    try {
      const r = await compartirImagen(d, semanaVista ?? semanaActual(), e());
      if (r === 'descargada') toast('🖼️ Imagen descargada');
    } catch (err) { toast('No se pudo crear la imagen'); }
  },
  async 'gym-imagen-rutina'() {
    try {
      const r = await compartirRutina(semanaVista ?? semanaActual(), e());
      if (r === 'descargada') toast('🖼️ Imagen descargada');
    } catch (err) { toast('No se pudo crear la imagen'); }
  },
  'gym-analisis'({ dia }) {
    const d = buscarDia(e(), dia), sem = semanaVista ?? semanaActual();
    if (d) copiarTexto(promptEntreno(d, sem, textoDia(d, sem)), '📋 Análisis copiado: pégalo en Claude');
  },
  'gym-copiar'({ dia }) {
    const d = buscarDia(e(), dia);
    if (d) copiarTexto(textoDia(d, semanaVista ?? semanaActual()), 'Resumen de ' + d.nombre + ' copiado');
  },
  'semana-nueva'() {
    const n = semanaActual() + 1, lunes = lunesDe(n);
    if (!confirm('¿Abrir la semana ' + n + ' (' + fechaCorta(lunes) + ' – ' + fechaCorta(sumarDias(lunes, 6)) + ')?\n\nLo que registres desde ahora va a esa semana, y lo de la semana ' + (n - 1) + ' pasa a ser el "último registro".')) return;
    semanaVista = abrirSemana();
    repintar();
    toast('Semana ' + semanaVista + ' abierta');
  },
  'semana-quitar'() {
    if (!confirm('¿Quitar la semana ' + semanaActual() + '? No tiene nada anotado.')) return;
    quitarSemana();
    semanaVista = semanaActual();
    repintar();
  },
  // ⚠️ Registro raro: "inc" no cuenta en la fuerza, "ok" está bien, "quitar" deshace la respuesta
  'gym-raro'({ sem, clave, i, v }) {
    const reg = e().semanas[sem] && e().semanas[sem][clave];
    if (!reg) return;
    const id = i === 'p' ? 'p' : Number(i), sin = (l) => (l || []).filter((x) => String(x) !== String(id));
    reg.incompletas = sin(reg.incompletas); reg.revisadas = sin(reg.revisadas);
    if (v === 'inc') reg.incompletas.push(id);
    if (v === 'ok') reg.revisadas.push(id);
    if (!reg.incompletas.length) delete reg.incompletas;
    if (!reg.revisadas.length) delete reg.revisadas;
    guardar();
    if (v === 'inc') toast('Listo: no cuenta en la comparación de fuerza');
  },
  // Reps en reserva de una serie ya hecha (por defecto la última). Tocar el mismo número no lo quita. src/gym.js ponerRir
  'gym-rir'({ fila: id, v, serie = null }) {
    marcarVariante(id);
    ponerRir((registros(semanaVista)[id] ??= {}), v, serie == null || serie === '' ? null : Number(serie));
    delete rirSerie[id];
    guardar();
  },
  // 🏋️ ¿La máquina tiene más peso? «sí» anula el tope (también el de las cuatro conocidas). «no» guarda el último peso.
  // El mismo nombre (Pierna A y Pierna B) comparte el número.
  'gym-tope'({ fila: id, v, peso, unidad }) {
    const info = buscarFila(id);
    if (!info) return;
    const cfg = (e().config.topesMaquina ??= {});
    if (v === 'si') {
      if ((topeConocido(info.ej.nombre) != null || cfg[info.ej.id]) && !confirm('¿Esta máquina sí tiene más peso?\n\nLa app volverá a pedir el kilo de más.')) return;
      guardarTopeEn(info.ej, 0);
      guardar();
      toast('Listo: esta máquina sí tiene más peso');
      return;
    }
    if (v !== 'no') return;
    const n = numero(peso);
    if (!(n > 0)) { toast('No pude guardar el tope'); return; }
    const u = unidad === 'discos' ? 'discos' : 'kg';
    guardarTopeEn(info.ej, n, u);
    guardar();
    toast('Tope en ' + formatoPeso(n) + ' ' + u + ': hoy el mismo peso y avanzas de otra forma');
  },
  // Casilla del peso máximo: en Editar (⋯) y en la tarjeta del entreno. Vacío vuelve al de siempre. 0 = sin tope.
  'gym-tope-numero'({ ej: id }, el) {
    const ej = ejPorId(id);
    if (!ej) return;
    const pedido = topePedido(el && el.value);
    if (!pedido.ok) { toast('Escribe el peso máximo en kg, vacío o 0'); repintar(); return; }
    const antes = ((e().config && e().config.topesMaquina) || {})[ej.id];
    const igual = (pedido.valor == null && antes == null) || antes === pedido.valor;
    if (igual) return;
    guardarTopeEn(ej, pedido.valor);
    guardar();
    const conocido = topeConocido(ej.nombre);
    toast(pedido.valor > 0 ? 'Tope en ' + formatoPeso(pedido.valor) + ' kg'
      : pedido.valor === 0 ? 'Esta máquina no tiene tope'
      : conocido != null ? 'Volvió al tope de siempre (' + formatoPeso(conocido) + ' kg)'
      : 'Sin tope de máquina');
  },
  // 🎯 «Usar este peso»: pone el peso recomendado en el campo (se puede cambiar a mano después)
  'gym-usar-meta'({ fila: id, peso, unidad }) {
    marcarVariante(id);
    const reg = (registros(semanaVista)[id] ??= {});
    reg.peso = String(peso).replace('.', ',');
    if (unidad) { reg.unidad = unidad === 'discos' ? 'discos' : 'kg'; reg.unidadElegida = 1; }
    guardar();
    toast('Listo: ' + reg.peso + ' ' + (reg.unidad || 'kg'));
  },
  // Elegir a qué serie van los chips de «Te quedaban» (para corregir una que no es la última)
  'gym-rir-serie'({ fila: id, k }) { rirSerie[id] = rirSerie[id] === Number(k) ? undefined : Number(k); repintar(); },
  // «Te quedaban» de la serie que todavía no se anota. Elegir otro número lo cambia; no se puede dejar vacío.
  'gym-rir-antes'({ fila: id, v }) {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > 4) return;
    rirPorAnotar[id] = n;
    repintar();
  },
  'fuerza-ej'(ds, el) { fuerzaEj = el.value; repintar(); },
  // Elegir la variante: en la semana actual también queda para la próxima vez; lo ya anotado esa semana pasa a esa variante
  'gym-variante'({ ej: id, v, sufijo = '' }) { elegirVariante(id, v, sufijo); },
  'gym-variante-nueva'({ ej: id, sufijo = '' }) {
    const ej = ejPorId(id);
    if (!ej) return;
    const nombre = (prompt('¿Cómo se llama la otra forma de hacer "' + ej.nombre + '"?\n\nEj.: Paralelas, Barra Z, Máquina, Mancuernas.\nCada una lleva su propio historial, meta y peso sugerido.') || '').trim();
    if (!nombre) return;
    const lista = tieneVariantes(ej) ? ej.variantes : [ej.nombre];
    if (lista.some((x) => x.toLowerCase() === nombre.toLowerCase())) { toast('Ya existe "' + nombre + '"'); return; }
    // Lo anotado antes queda en la primera (el nombre del ejercicio)
    for (const x of mismos(ej.nombre)) x.variantes = [...lista, nombre];
    elegirVariante(id, nombre, sufijo);
  },
  // Ronda de la biserie: suma la serie de A1 y la de A2 (las que tengan reps) y arranca un solo descanso
  'gym-ronda'({ a, b }, el) {
    const ejs = [a, b].map((id) => ejPorId(id));
    const caja = el.closest('.bis-ronda, [data-ronda]'), filas = ejs.map((ej) => avanceEj(ej, semanaVista).fila);
    const campos = filas.map((f) => f && caja.querySelector('[data-serie="ronda@' + f.id + '"]')), valores = campos.map((c) => (c ? c.value.trim() : ''));
    const valido = (v) => /^\d+([.,]\d+)?$/.test(v);
    if (!valores.some(valido)) { toast('Escribe las reps de A1 y A2'); (campos.find(Boolean) || el).focus(); return; }
    campos.forEach((c) => { if (c) c.value = ''; });
    const descanso = Math.max(...filas.filter(Boolean).map((f) => f.descanso));
    const bajaron = [];
    filas.forEach((f, k) => {
      if (!f || !valido(valores[k])) return;
      const r = anotarSeries(f.id, valores[k]);
      avisarRirVacio(f.id, r.antes);
      if (r.alTope) bajaron.push(ejs[k].nombre);
    });
    if (bajaron.length) toast('🏋️ ' + bajaron.join(' y ') + ': quedó en el máximo de la máquina. Elige cuántas te quedaban');
    if (ejs.some((ej) => avanceEj(ej, semanaVista).fila) && !extraAtrasado('', diaDeEjercicio(e(), a))) iniciar('descanso', descanso, 'Biserie: ' + ejs.map((ej) => ej.nombre).join(' + '));
  },
  // "A / b" se separa en dos ejercicios en biserie (lo anotado hasta hoy queda en el primero)
  'gym-biserie'({ ej: id }) {
    const d = diaDeEjercicio(e(), id), j = d.ejercicios.findIndex((y) => y.id === id), ej = d.ejercicios[j];
    const nombres = nombresBiserie(ej.nombre);
    if (!nombres || !confirm('¿Separar "' + ej.nombre + '" en una biserie?\n\nA1: ' + nombres[0] + '\nA2: ' + nombres[1] + '\n\nLo anotado hasta hoy queda en ' + nombres[0] + '. Los nombres se cambian en Editar.')) return;
    congelarAntesDe(e(), semanaActual());
    const nuevoId = d.id + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const filas = filasDeEsquema(ej.filas.map((f) => (f.tipo === 'Series' ? '' : f.tipo + ' ') + f.esquema).join(' · ')).map((f, k) => ({ ...f, id: nuevoId + '-' + (k + 1), descanso: ej.filas[k] ? ej.filas[k].descanso : f.descanso }));
    d.ejercicios.splice(j + 1, 0, { id: nuevoId, nombre: nombres[1], musculo: ej.musculo, nota: '', filas });
    ej.nombre = nombres[0];
    ej.biserie = true;
    guardar();
    toast('🔁 Biserie lista: anota cada ronda con los dos ejercicios');
  },
  'gym-biserie-quitar'({ ej: id }) {
    for (const d of rutinaConExtras(e())) for (const ej of d.ejercicios) if (ej.id === id) delete ej.biserie;
    guardar();
  },
  peso({ fila: id }, el) { marcarVariante(id); (registros(semanaVista)[id] ??= {}).peso = el.value.trim(); guardar(); },
  unidad({ fila: id }, el) {
    marcarVariante(id);
    const reg = (registros(semanaVista)[id] ??= {});
    reg.unidad = el.value === 'discos' ? 'discos' : 'kg';
    reg.unidadElegida = 1;
    guardar();
  },
  reps({ fila: id }, el) {
    const antes = repsDe((registros(semanaVista)[id] || {}).reps).length;
    cambiarReps(id, el.value);
    avisarRirVacio(id, antes);
  },
  serie({ fila: id }, el) {
    // Una serie ("12") o varias de una vez ("15 15"). Vacío: parte del mínimo de la tentativa (8 si el plan es 8-12).
    // En reps (no en segundos) hay que elegir «Te quedaban» antes: si no, no se guarda.
    const infoSerie = buscarFila(id), pideRir = infoSerie && infoSerie.f && infoSerie.f.unidad !== 's';
    if (pideRir && rirPorAnotar[id] == null) { toast('Elige cuántas te quedaban'); return; }
    const campo = el.parentNode.querySelector('[data-serie]');
    let n = campo.value.replace(/\s+/g, ' ').trim();
    if (!n) { const f = buscarFila(id).f; if (f && f.min) n = String(f.min); }
    const conTeclado = document.activeElement === campo;
    if (!/^\d+([.,]\d+)?( \d+([.,]\d+)?)*$/.test(n)) { toast('Escribe las reps de la serie'); campo.focus(); return; }
    campo.value = '';
    const ejId = infoSerie.ej.id, reserva = rirPorAnotar[id];
    delete rirPorAnotar[id];
    anotarSeries(id, n, pideRir ? { rirs: repsDe(n).map(() => reserva) } : {});
    // Si la fila se terminó, el campo desaparece: el foco pasa a la siguiente serie del mismo ejercicio (si no hay, main.js lleva al siguiente)
    if (conTeclado) setTimeout(() => {
      if (document.activeElement && document.activeElement.matches('[data-serie]')) return;
      const tarjeta = [...document.querySelectorAll('[data-ancla^="ej-"]')].find((t) => t.dataset.ancla === 'ej-' + ejId), sig = tarjeta && tarjeta.querySelector('[data-serie]');
      if (sig) { sig.focus({ preventScroll: true }); sig.scrollIntoView({ block: 'nearest' }); }
    }, 80);
  },
  // 👆 Modo Directo (pantallas/GymToque.tsx): tocar «Te quedaban» guarda la serie con las reps que se ven y arranca el descanso
  'gym-toque'({ fila: id, reps, v }) {
    const info = buscarFila(id), n = numero(reps);
    if (!info || !rirValido(v)) return;
    if (!repsValidas(n)) { toast('Revisa las reps de la serie'); return; }
    if (Math.abs(Date.now() - ultimoToque) < TOQUE_DOBLE) return;
    ultimoToque = Date.now();
    const deshacer = fotoFila(id), { aviso } = anotarSeries(id, textoPeso(n), { rirs: [Number(v)], deshacer });
    const reg = registros(semanaVista)[id], p = numero(reg.peso);
    deshacer.peso = reg.peso ?? '';
    if (aviso) return;
    toast('✓ ' + (p != null ? formatoPeso(p) + ' ' + (reg.unidad || 'kg') + ' × ' : 'Sin peso × ') + textoPeso(n) + ', te quedaban ' + (Number(v) === 4 ? '4+' : v), deshacer);
  },
  'gym-corregir'({ fila: id, serie, reps, v }) {
    const reg = registros(semanaVista)[id], k = Number(serie), n = numero(reps);
    if (!reg || !rirValido(v) || !(k >= 0 && k < repsDe(reg.reps).length)) return;
    if (!repsValidas(n)) { toast('Revisa las reps de la serie'); return; }
    ultimoToque = Date.now();
    const deshacer = fotoFila(id);
    cambiarReps(id, conSerie(reg, k, n), true);
    ponerRir(reg, v, k);
    guardar();
    toast('✓ Serie ' + (k + 1) + ' corregida', deshacer);
  },
  'gym-borrar-serie'({ fila: id, serie }) {
    const reg = registros(semanaVista)[id], k = Number(serie);
    if (!reg || !(k >= 0 && k < repsDe(reg.reps).length)) return;
    const deshacer = fotoFila(id);
    quitarSerie(reg, k);
    cambiarReps(id, reg.reps, true);
    ultimoEj = buscarFila(id).ej.id;
    guardar();
    toast('Serie ' + (k + 1) + ' borrada', deshacer);
  },
  // 🏋️ Botón Gym de hoy: varios ejercicios del día de una vez. No arranca el reloj ni el descanso (el entreno ya pasó).
  // filas: JSON [{ id, reps, peso }] de las casillas. texto: el renglón de antes, por si llega uno viejo.
  // rirs: JSON { idFila: [rir de cada serie nueva] }. Cada serie pide el suyo.
  'gym-rapido'({ texto, rirs, filas }) {
    const plan = gymRapidoDeHoy();
    if (!plan) { toast('Hoy no toca gym'); return; }
    let items = null;
    if (filas) { try { items = JSON.parse(filas); } catch { items = null; } }
    const visto = Array.isArray(items) ? desdeFormulario(items, plan.ejercicios) : interpretarGym(texto, plan.ejercicios);
    if (!visto.listos.length) { toast(visto.quedan[0] ? visto.quedan[0].motivo : 'Escribe las reps de al menos un ejercicio'); return; }
    let mapa = null;
    try { mapa = JSON.parse(rirs || 'null'); } catch { mapa = null; }
    const rirOk = (v) => { const n = Number(v); return v != null && v !== '' && Number.isInteger(n) && n >= 0 && n <= 4; };
    const completo = mapa && visto.listos.every((item) => item.filas.every((fila) => Array.isArray(mapa[fila.id]) && fila.reps.every((_, i) => rirOk(mapa[fila.id][i]))));
    if (!completo) { toast('Elige cuántas te quedaban en cada serie'); return; }
    const sem = semanaActual();
    let bajo = false;
    for (const item of visto.listos) for (const fila of item.filas) {
      // Con la hoja las series se completan: las nuevas van después de las que ya estaban
      const { alTope } = anotarSeries(fila.id, fila.reps.join(' '), { sem, pedido: item.corporal ? null : fila.peso, unidad: fila.unidad, rirs: mapa[fila.id].map(Number), silencio: true, desdeCero: !Array.isArray(items) });
      if (alTope) bajo = true;
    }
    // ⏱ Si el entreno de este día está en marcha (▶ de la hoja), cada serie lo mantiene vivo, como en el día
    const x = entrenoHoy();
    if (x && x.dia === plan.id && !x.fin) {
      let y = x;
      for (const item of visto.listos) for (const fila of item.filas) for (let k = 0; k < fila.reps.length; k++) y = anotarEnEntreno(y, plan.id);
      ponerEntreno(y);
    }
    guardar();
    toast('✓ ' + (visto.listos.length === 1 ? visto.listos[0].nombre : visto.listos.length + ' ejercicios') + (visto.quedan.length ? '. Lo demás no se guardó' : '') + (bajo ? '. Quedó en el máximo de la máquina' : ''));
  },
  // El peso que muestra la hoja pasa al día, aunque todavía no haya reps. No pisa una sesión ya anotada.
  'gym-rapido-pesos'({ filas, pisar }) {
    const plan = gymRapidoDeHoy();
    if (!plan) return;
    let items = [];
    try { items = JSON.parse(filas || '[]'); } catch { return; }
    if (!Array.isArray(items) || !items.length) return;
    const porId = new Map();
    for (const ej of plan.ejercicios) for (const f of ej.filas) porId.set(f.id, { ej, f });
    const sem = semanaActual();
    let cambio = false;
    for (const item of items) {
      const hit = porId.get(item && item.id);
      if (!hit || hit.ej.corporal || hit.ej.biserie || hit.f.unidad === 's' || repsDe(hit.f.reps).length) continue;
      const n = Number(item.peso);
      if (!Number.isFinite(n)) continue;
      const reg = (registros(sem)[item.id] ??= {});
      if (repsDe(reg.reps).length) continue;
      const texto = textoPeso(n);
      const u = unidadPedida(item.unidad) || hit.f.unidadPeso || 'kg';
      // Al abrir no se pisa un peso ya puesto. Sí se corrige la unidad (el kg que dejó sola la hoja).
      if (!pisar && String(reg.peso || '').trim()) {
        if (ponerUnidad(reg, u, item.elegida)) cambio = true;
        continue;
      }
      const pesoNuevo = reg.peso !== texto;
      const unidadNueva = ponerUnidad(reg, u, item.elegida);
      if (!pesoNuevo && !unidadNueva) continue;
      reg.peso = texto;
      cambio = true;
    }
    if (cambio) guardar();
  },
  'gym-rapido-peso'({ fila: id, peso, unidad, elegida }) {
    const plan = gymRapidoDeHoy();
    const hit = plan && plan.ejercicios.flatMap((ej) => ej.filas.map((f) => ({ ej, f }))).find((x) => x.f.id === id);
    const crudo = String(peso ?? '').trim();
    const n = Number(crudo.replace(',', '.'));
    const tienePeso = crudo !== '' && Number.isFinite(n);
    const u = unidadPedida(unidad) || (hit && hit.f.unidadPeso) || '';
    if (!hit || hit.ej.corporal || hit.f.unidad === 's' || repsDe(hit.f.reps).length || (!tienePeso && !u)) return;
    const sem = semanaActual();
    const reg = (registros(sem)[id] ??= {});
    if (repsDe(reg.reps).length) return;
    let cambio = false;
    if (tienePeso) {
      const texto = textoPeso(n);
      if (reg.peso !== texto) { reg.peso = texto; cambio = true; }
    }
    if (ponerUnidad(reg, u, elegida)) cambio = true;
    if (cambio) guardar();
  },
  // ✏️ Corregir la hora de inicio o de fin del entreno de fuerza de un día (k: inicio | fin, el valor "HH:MM")
  'entreno-hora'({ f, k }, el) {
    const x = ((e().dias[f] || {}).entreno);
    if (!x || !/^\d\d:\d\d$/.test(el.value)) return;
    const ts = new Date(f + 'T' + el.value + ':00').getTime(), otro = k === 'inicio' ? (x.fin || x.ultimo) : x.inicio;
    if (otro && (k === 'inicio' ? ts >= otro : ts <= otro)) { toast(k === 'inicio' ? 'El inicio tiene que ser antes del fin' : 'El fin tiene que ser después del inicio'); repintar(); return; }
    x[k] = ts;
    if (k === 'inicio' && !x.fin && x.ultimo && x.ultimo < ts) x.ultimo = ts;
    guardar();
    toast('✓ Fuerza: ' + minutosEntreno({ ...x, fin: x.fin || x.ultimo || ts }) + ' min');
  },
  'gym-entreno-empezar'({ dia: d }) { verTodo = false; elegido = null; diaDe().entreno = { dia: d, inicio: Date.now() }; guardar(); toast('⏱ Entreno en marcha'); },
  // Un renglón: "press banca 4×6-8 pecho". Vale desde esta semana; las pasadas siguen como las hiciste.
  'gym-ej-linea'({ dia }) {
    const d = buscarDia(e(), dia);
    const el = document.getElementById('plan-linea');
    const linea = lineaDeEjercicio(el && el.value);
    if (!d || !linea) { toast('Escríbelo así: press banca 4×6-8 pecho'); if (el) el.focus(); return; }
    const conocido = musculoConocido(linea.musculo);
    const musculo = conocido || (linea.musculo ? linea.musculo.charAt(0).toUpperCase() + linea.musculo.slice(1) : '');
    let filas;
    try { filas = filasDeEsquema(linea.esquema, musculo === 'Core' ? DESCANSOS.Core : DESCANSOS.Series); } catch (err) { toast('No entendí las series. Ej.: 4×6-8 o Top 1×4-7 · Back-off 2×8-12'); if (el) el.focus(); return; }
    congelarAntesDe(e(), semanaActual());
    const id = d.id + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    d.ejercicios.push({ id, nombre: linea.nombre, musculo, nota: '', filas: filas.map((f, k) => ({ ...f, id: id + '-' + (k + 1) })) });
    if (el) el.value = '';
    guardar();
    toast('＋ ' + linea.nombre + ' en ' + d.nombre);
  },
  // 🚶 La caminada de siempre, en el cardio de este día y de esta semana
  'gym-caminada'({ dia }) {
    const d = buscarDia(e(), dia);
    if (!d) return;
    if (!d.cardio) { congelarAntesDe(e(), semanaActual()); d.cardio = CAMINADA.nombre; }
    const c = (registros(semanaVista)[claveCardio(d)] ??= {});
    c.min = CAMINADA.min; c.vel = CAMINADA.vel; c.incl = CAMINADA.incl;
    if (!c.nota) c.nota = CAMINADA.nota;
    guardar();
    toast('🚶 Caminada en el día: ' + textoCaminada());
  },
  // en: la hora de cierre cuando se cierra solo (sin aviso)
  'gym-entreno-terminar'({ en }) {
    const x = entrenoHoy();
    if (!x || x.fin) return;
    x.fin = en ? Number(en) : Date.now();
    guardar();
    if (!en) toast('✓ Fuerza: ' + fuerzaHoy(x) + ' min', () => { delete x.fin; guardar(); });
  },
  // 🎯 Modo «Entrenando»: ver la lista entera, volver al foco y elegir otro ejercicio (‹ › o «Sigue»)
  'gym-foco-ver-todo'() { verTodo = true; repintar(); window.scrollTo(0, 0); },
  'gym-foco-enfocar'() { verTodo = false; elegido = null; enfocar = true; repintar(); window.scrollTo(0, 0); },
  'gym-foco-elegir'({ ej }) { elegido = ej || null; repintar(); window.scrollTo(0, 0); },
  'gym-ocupada'({ ej }) {
    elegido = null;
    saltados.add(ej);
    if (ultimoEj === ej) ultimoEj = null;
    enfocar = true;
    const d = diaDeEjercicio(e(), ej), sig = d && d.ejercicios.find((y) => y.id === ejActual(d, semanaVista));
    repintar();
    toast(sig && sig.id !== ej ? '⏭ Lo dejamos para después. Sigue con ' + sig.nombre : 'No hay otro pendiente: este sigue siendo el que va');
  },
  // 🚦 Antes de entrenar: k = sueno | energia (1-3; tocar el mismo lo quita) | trago (anoche: 1 poco, 2 bastante; -1 = no tomé) o min (minutos disponibles; el mismo = sin límite)
  // 🏅 Perfil del deportista (📈 Progreso → ProgresoPerfil.tsx): config.deportista; la estatura va en dieta.config
  'dep-poner'({ k, v }, el) {
    const est = e(), d = ((est.config ??= {}).deportista ??= {}), chip = v !== undefined, t = String(chip ? v : (el && el.value) || '').trim();
    if (k === 'estatura') {
      const c = ((est.dieta ??= {}).config ??= {}), n = Number(t.replace(',', '.'));
      if (!t) delete c.estatura; else if (!(n >= 100 && n <= 230)) { toast('Escribe tu estatura en cm (ej.: 175)'); repintar(); return; } else c.estatura = Math.round(n);
    } else if (k === 'experiencia') {
      const n = Number(t.replace(',', '.'));
      if (!t) delete d.experiencia; else if (!(n >= 0 && n <= 60)) { toast('Escribe los años (ej.: 2 o 0,5)'); repintar(); return; } else d.experiencia = Math.round(n * 10) / 10;
    } else if (k === 'nacimiento') {
      if (!t) delete d.nacimiento; else if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || t > iso() || t < '1920-01-01') { toast('Revisa la fecha'); repintar(); return; } else d.nacimiento = t;
    } else if (k === 'lesiones') {
      if (!t) delete d.lesiones; else d.lesiones = t.toLowerCase() === 'ninguna' ? '' : t.slice(0, 200);
    } else if (['objetivo', 'lugar', 'sexo'].includes(k)) {
      if (d[k] === t) delete d[k]; else d[k] = t;
    } else return;
    guardar();
  },
  'gym-listo'({ k, v }) {
    if (!['sueno', 'energia', 'min', 'descarga', 'trago', 'estres', 'dolor', 'motivacion'].includes(k)) return;
    const l = (diaDe().listo ??= {}), n = Number(v);
    if (!n || l[k] === n) delete l[k]; else l[k] = n;
    if (k === 'min') enfocar = true;
    guardar();
    if (k === 'descarga') toast(l.descarga ? '🔻 Hoy liviano: 15 % menos de peso en cada ejercicio' : 'Hoy con tus pesos de siempre');
  },
  // 🔻 Semana de descarga de la semana que se ve: v = si (activarla), no (esta semana no) o auto (lo que diga el plan)
  'gym-descarga'({ v }) {
    const sem = semanaVista ?? semanaActual(), d = (e().descargas ??= {});
    if (v === 'si') d[sem] = true; else if (v === 'descanso') d[sem] = 'descanso'; else if (v === 'no') d[sem] = false; else delete d[sem];
    guardar();
    toast(v === 'si' ? '🔻 Semana ' + sem + ' en descarga: la mitad de las series, mismo peso' : v === 'descanso' ? '🛌 Semana ' + sem + ': descarga sin ir al gym. Descansa' : v === 'no' ? 'Semana ' + sem + ' normal' : 'Listo');
  },
  // 📸 Foto de progreso de hoy: la foto queda en tu celular; aquí solo la fecha, para recordarte la próxima
  'gym-foto'() {
    const d = diaDe();
    if (d.foto) delete d.foto; else d.foto = true;
    guardar();
    toast(d.foto ? '📸 Anotada: te aviso en 4 semanas' : 'Foto quitada');
  },
  // 🎯 Técnica de un ejercicio (k: tecnica | video), igual en el mismo ejercicio de todos los días
  // 🛡️ Plan de articulaciones: ✓ hiciste hoy el ejercicio de esa zona del banco (dias[hoy].cuidado, src/progresion.js)
  'gym-cuidado'({ zona }) {
    const si = alternarCuidado(diaDe(iso()), zona);
    guardar();
    toast(si ? '✓ Anotado: así se fortalecen los tendones' : 'Quitado');
  },
  'gym-tecnica'({ ej: id, k }, el) {
    const ej = ejPorId(id), v = el.value.trim();
    if (!ej || !['tecnica', 'video'].includes(k)) return;
    if (k === 'video' && v && !videoValido(v)) { toast('El enlace tiene que empezar con https://'); return; }
    for (const x of mismos(ej.nombre)) { if (v) x[k] = v; else delete x[k]; }
    guardar();
  },
  'gym-molestia'({ n, v }) {
    const d = diaDe(), m = (d.molestias ??= {}), nivel = Number(v);
    if (!nivel || m[n] === nivel) { delete m[n]; if (d.molestiaZona) { delete d.molestiaZona[n]; if (!Object.keys(d.molestiaZona).length) delete d.molestiaZona; } } else m[n] = nivel;
    guardar();
  },
  // 🛡️ Plan de cuidado de 2 semanas (src/dolor.js): empezar (con tirando/empujando/las dos), cambiar el tipo, alargar 1 semana y terminar
  'dolor-plan'({ zona, patron, vuelta }) {
    const est = e(), planes = (est.cuidadoPlan ??= {});
    if (planes[zona] && !vuelta) planes[zona].patron = patron || planes[zona].patron;
    else planes[zona] = nuevoPlan(zona, iso(), semanaActual(), patron || 'ambos', !!vuelta);
    guardar();
    if (vuelta) toast('🦵 Vuelta suave: subes de a poco mientras no duela');
  },
  // 🧘 Movilidad (src/movilidad.js): marcar uno (id) o todos ('*'); elegir una rutina armada o poner/quitar uno de tu lista
  'movi-marcar'({ id }) {
    const d = diaDe(), lista = listaMovilidad(e().config), nuevos = marcarMovilidad(d.movilidad, id, lista);
    if (nuevos.length) d.movilidad = nuevos; else delete d.movilidad;
    guardar();
  },
  'movi-lista'({ rutina, id }) {
    const c = (e().config ??= {});
    if (rutina && RUTINAS_MOVILIDAD[rutina]) c.movilidad = { lista: [...RUTINAS_MOVILIDAD[rutina].ids] };
    else if (id) {
      const l = listaMovilidad(c), s = l.includes(id) ? l.filter((x) => x !== id) : [...l, id];
      if (s.length) c.movilidad = { lista: s };
    }
    guardar();
  },
  'movi-quitar-lista'() {
    if (e().config) delete e().config.movilidad;
    guardar();
  },
  'dolor-alargar'({ zona }) {
    const p = planDe(e(), zona);
    if (!p) return;
    p.hasta = sumarDias(p.hasta > iso() ? p.hasta : iso(), 7);
    guardar(); toast('🛡️ Plan alargado 1 semana');
  },
  'dolor-terminar'({ zona }) {
    const est = e();
    if (!est.cuidadoPlan || !est.cuidadoPlan[zona]) return;
    delete est.cuidadoPlan[zona];
    if (!Object.keys(est.cuidadoPlan).length) delete est.cuidadoPlan;
    guardar(); toast('🛡️ Plan terminado: vuelve a subir de a poco');
  },
  // 📏 Dolor 0-10 en un ejercicio (durante el plan): también queda como molestia (4-6 leve, 7+ fuerte) para el semáforo y el historial
  'gym-dolor'({ n, v, zona }) {
    const d = diaDe(), dol = (d.dolor ??= {}), val = Number(v);
    if (dol[n] === val) delete dol[n]; else dol[n] = val;
    if (!Object.keys(dol).length) delete d.dolor;
    const nivel = n in (d.dolor || {}) ? molestiaDeDolor(val) : 0, m = (d.molestias ??= {});
    if (nivel) { m[n] = nivel; (d.molestiaZona ??= {})[n] = zona; }
    else { delete m[n]; if (d.molestiaZona) { delete d.molestiaZona[n]; if (!Object.keys(d.molestiaZona).length) delete d.molestiaZona; } }
    if (!Object.keys(m).length) delete d.molestias;
    guardar();
  },
  'dolor-manana'({ zona, v }) {
    const d = diaDe(), dm = (d.dolorManana ??= {}), val = Number(v);
    if (dm[zona] === val) delete dm[zona]; else dm[zona] = val;
    if (!Object.keys(dm).length) delete d.dolorManana;
    guardar();
  },
  // 🛡️ Dónde dolió (codo, hombro…): con eso el semáforo frena también los otros ejercicios que cargan esa articulación
  'gym-molestia-zona'({ n, z }) {
    const d = diaDe(), mz = (d.molestiaZona ??= {});
    if (mz[n] === z) delete mz[n]; else mz[n] = z;
    if (!Object.keys(mz).length) delete d.molestiaZona;
    guardar();
  },
  // Seguir cuenta como actividad: sin esto, si la última serie fue hace más de 90 min, el cierre automático
  // (entrenoQuieto) lo volvía a terminar al instante y el contador se quedaba en "Seguir"
  // Si el cardio de ese día está corriendo, se cierra (fuerza y cardio no corren a la vez; el rato del cardio no se le
  // cuenta a la fuerza, ver tiemposDia)
  'gym-entreno-seguir'() {
    const x = entrenoHoy();
    if (!x) return;
    const d = buscarDia(e(), x.dia), c = d && d.cardio ? registros(semanaActual())[claveCardio(d)] : null, ahora = Date.now();
    let cardio = '';
    if (c && c.inicio && !c.fin) { c.fin = ahora; c.min = Math.max(1, Math.round((c.fin - c.inicio) / 60000)); cardio = '🏃 Cardio: ' + c.min + ' min. '; }
    delete x.fin; x.ultimo = ahora; guardar(); toast(cardio + '⏱ Fuerza en marcha');
  },
  nota({ ej: id }, el) {
    for (const d of rutinaConExtras(e())) for (const ej of d.ejercicios) if (ej.id === id) ej.nota = el.value.trim();
    guardar(false);
  },
  'nota-calentamiento'({ dia }, el) {
    const d = buscarDia(e(), dia);
    if (d) d.notaCalentamiento = el.value.trim();
    guardar(false);
  },
});
