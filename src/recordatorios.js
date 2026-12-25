// 🔔 Reglas de los recordatorios (sin pantalla, para poder probarlas): estado de cada uno (km o tiempo, lo que pase
// primero), lo próximo, racha, programar, avisos con hora, posponer, omitir, pausar, categoría, frecuencia, próximos
// 7 días, historial y estadísticas. Todo campo es opcional: un recordatorio viejo da el mismo estado que antes.
// Un recordatorio: { id, nombre, icono, cadaDias, cadaMeses, cadaKm, diaMes, fechaAnual 'MM-DD', empieza, diario,
//   vehiculo, categoria (de Finanzas), grupo (hogar, moto, salud…), hora 'HH:MM', monto, avisarDias, importante,
//   pausado, posponerHasta, registro: [{ fecha, tipo: 'pospuesto', hasta }], nota,
//   hechos: [{ fecha, km, costo, omitido }] }
import { iso, sumarDias, diasEntre } from './fechas.js';
import { ritmoKm, kmActual, fechaPago, sumarMeses, mesDe, recordatoriosAutomaticos } from './finanzas-base.js';
import { PLANTILLAS_RECORDATORIO, GRUPOS_PLANTILLA } from './datos_finanzas.js';
import { estadoEvento } from './eventos.js';

// La nota larga o un enlace es lo que se pega en observaciones. Una nota corta no pide botón de copiar.
export function notaParaCopiar(nota) {
  const s = String(nota || '').trim();
  if (!s) return '';
  if (s.length > 60 || /https?:\/\//.test(s)) return s;
  return '';
}

// Si la nota es solo un enlace http(s), se abre de un toque. Un texto con un enlace en el medio no.
export function enlaceDeNota(nota) {
  const s = String(nota || '').trim();
  if (!/^https?:\/\/\S+$/i.test(s)) return '';
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' ? s : '';
  } catch { return ''; }
}

const llano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
// Lo de cada semana o menos avisa un cuarto del intervalo antes (mínimo 1 día); lo demás, 14 días
const ventanaCorta = (cadaDias) => Math.min(14, Math.max(1, Math.round(cadaDias / 4)));

// Próxima fecha con ese 'MM-DD' desde «desde» (29 de febrero en un año que no es bisiesto → 28)
export function proximaAnual(mmdd, desde = iso()) {
  if (!/^\d{2}-\d{2}$/.test(mmdd || '')) return null;
  const [m, d] = mmdd.split('-').map(Number);
  for (let a = Number(desde.slice(0, 4)); ; a++) {
    const mes = a + '-' + String(m).padStart(2, '0'), f = fechaPago(d, mes);
    if (f >= desde) return f;
  }
}

// Los de fecha fija (día del mes o una al año) cuentan desde el día en que se crearon: así uno que se vence sin registro
// sigue vencido. A los de antes, que no traen esa fecha, se les pone la de hoy. Devuelve a cuántos
export function ponerCreados(lista, hoy = iso()) {
  let n = 0;
  for (const x of lista || []) if ((x.diaMes || x.fechaAnual) && !x.creado) { x.creado = hoy; n++; }
  return n;
}

// El estado sin pausar ni posponer: lo que pase primero, los km o el tiempo
function estadoBase(rec, vehiculo, hoy) {
  const ultimo = rec.hechos.length ? rec.hechos[rec.hechos.length - 1] : null, avisar = Number(rec.avisarDias);
  const conAviso = (def) => (avisar >= 0 && rec.avisarDias !== '' && rec.avisarDias != null ? avisar : def);
  // Todos los días: pendiente hasta que se marque hoy; mañana vuelve a salir
  if (rec.diario) {
    const hecho = !!ultimo && ultimo.fecha === hoy;
    return { estado: hecho ? 'al-dia' : 'pendiente', ultimo, proxFecha: hecho ? sumarDias(hoy, 1) : hoy, faltaDias: hecho ? 1 : 0 };
  }
  // Una sola vez (＋ Anotar rápido): con fecha avisa ese día; sin fecha es una ✅ tarea, pendiente hasta marcarla.
  // Hecha u omitida queda terminada: sale de la lista y queda en el historial
  if (rec.unaVez) {
    if (ultimo) return { estado: 'al-dia', terminado: true, ultimo };
    if (!rec.fecha) return { estado: 'pendiente', tarea: true };
    const faltaDias = diasEntre(hoy, rec.fecha);
    return { estado: faltaDias < 0 ? 'vencido' : faltaDias <= conAviso(1) ? 'pronto' : 'programado', proxFecha: rec.fecha, faltaDias };
  }
  if (!ultimo && rec.empieza) {
    // Algo que aún no empieza (una hipoteca a futuro): no pide nada hasta 14 días antes del primer pago
    // (en lo de cada semana o menos, un cuarto del intervalo: si no, todo lo programado saldría ya)
    const faltaDias = diasEntre(hoy, rec.empieza), aviso = conAviso(rec.cadaDias && rec.cadaDias <= 7 && !rec.diaMes ? Math.max(1, Math.round(rec.cadaDias / 4)) : 14);
    return { estado: faltaDias < 0 ? 'vencido' : faltaDias <= aviso ? 'pronto' : 'programado', empieza: rec.empieza, faltaDias };
  }
  if (rec.diaMes && !rec.cadaKm) {
    // Día fijo: lo pagado hasta 14 días antes o después del vencimiento cuenta para ese mes
    const siguiente = (f) => fechaPago(rec.diaMes, mesDe(sumarMeses(f.slice(0, 7) + '-01', 1)));
    let proxFecha;
    if (ultimo) { proxFecha = fechaPago(rec.diaMes, mesDe(ultimo.fecha)); if (diasEntre(ultimo.fecha, proxFecha) <= 14) proxFecha = siguiente(ultimo.fecha); }
    else { const desde = rec.creado || hoy; proxFecha = fechaPago(rec.diaMes, mesDe(desde)); if (proxFecha < desde) proxFecha = siguiente(desde); }
    const faltaDias = diasEntre(hoy, proxFecha);
    return { estado: faltaDias < 0 ? 'vencido' : faltaDias <= conAviso(7) ? 'pronto' : 'al-dia', ultimo, proxFecha, faltaDias };
  }
  if (rec.fechaAnual && !rec.cadaKm) {
    // Una fecha al año (cumpleaños, SOAT): lo hecho hasta 60 días antes o después cuenta para ese año
    const proxFecha = proximaAnual(rec.fechaAnual, ultimo ? sumarDias(ultimo.fecha, 61) : rec.creado || hoy);
    const faltaDias = diasEntre(hoy, proxFecha);
    return { estado: faltaDias < 0 ? 'vencido' : faltaDias <= conAviso(14) ? 'pronto' : 'al-dia', ultimo, proxFecha, faltaDias };
  }
  if (!ultimo) return { estado: 'sin-dato' };
  const km = vehiculo ? kmActual(vehiculo.km) : null, ritmo = vehiculo ? ritmoKm(vehiculo.km, hoy) : null;
  const res = { estado: 'al-dia', ultimo };
  let urgencia = Infinity;
  if (rec.cadaKm && ultimo.km != null) {
    res.proxKm = ultimo.km + rec.cadaKm;
    if (km != null) {
      res.faltaKm = res.proxKm - km;
      if (ritmo > 0) res.fechaKm = sumarDias(hoy, Math.max(0, Math.round(res.faltaKm / ritmo)));
      urgencia = Math.min(urgencia, res.faltaKm <= 0 ? -1 : res.faltaKm <= Math.max(200, rec.cadaKm * 0.1) ? 0 : 1);
    }
  }
  // Por tiempo: cada N meses o cada N días (motilada, inyección…); si están los dos, la fecha que llegue primero
  const fechas = [rec.cadaMeses && sumarMeses(ultimo.fecha, rec.cadaMeses), rec.cadaDias && sumarDias(ultimo.fecha, rec.cadaDias)].filter(Boolean).sort();
  if (fechas.length) {
    res.proxFecha = fechas[0];
    res.faltaDias = diasEntre(hoy, res.proxFecha);
    // "Pronto": 14 días antes; en lo que se repite cada pocos días, un cuarto del intervalo (mínimo 1 día)
    const aviso = conAviso(rec.cadaDias && res.proxFecha === sumarDias(ultimo.fecha, rec.cadaDias) ? ventanaCorta(rec.cadaDias) : 14);
    urgencia = Math.min(urgencia, res.faltaDias < 0 ? -1 : res.faltaDias <= aviso ? 0 : 1);
  }
  res.estado = urgencia < 0 ? 'vencido' : urgencia === 0 ? 'pronto' : 'al-dia';
  return res;
}

// Estado de un recordatorio. Además de los de siempre: 'pausado' (no avisa nunca) y 'pospuesto' (tocaba, pero lo
// corriste hasta s.hasta); en los dos, s.antes dice cuál sería sin eso
export function estadoRecordatorio(rec, vehiculo, hoy = iso()) {
  const s = estadoBase(rec, vehiculo, hoy);
  if (rec.pausado) return { ...s, estado: 'pausado', antes: s.estado };
  if (rec.posponerHasta && hoy < rec.posponerHasta && ['vencido', 'pronto', 'pendiente'].includes(s.estado)) return { ...s, estado: 'pospuesto', antes: s.estado, hasta: rec.posponerHasta };
  return s;
}

// ¿Ya llegó el día (o los km)? Desde ese día sale arriba en toda la app hasta que se marque, como lo de todos los días.
// s: lo que devuelve estadoRecordatorio. Sin registro, pausado o pospuesto no avisa
export function tocaYa(rec, s) {
  if (s.estado === 'pausado' || s.estado === 'pospuesto') return false;
  if (rec.diario) return s.estado === 'pendiente';
  if (s.estado === 'sin-dato') return false;
  return (s.faltaDias != null && s.faltaDias <= 0) || (s.faltaKm != null && s.faltaKm <= 0);
}

// Lo que muestra la tarjeta: la frase del próximo (el límite que llegue primero, km o fecha) y cuánto del ciclo ya pasó (0 a 1)
export function proximoRecordatorio(rec, s, kmHoy, hoy = iso()) {
  if (s.empieza) {
    const d = s.faltaDias;
    return { titulo: d > 1 ? 'Empieza en ' + d + ' días' : d === 1 ? 'Empieza mañana' : d === 0 ? 'Empieza hoy' : d === -1 ? 'Empezó ayer' : 'Empezó hace ' + -d + ' días', fecha: s.empieza, km: null, fraccion: 0 };
  }
  const nKm = (n) => Math.round(n).toLocaleString('es-CO') + ' km', opciones = [];
  if (s.proxKm != null) {
    const f = s.faltaKm;
    opciones.push({
      titulo: f == null ? 'A los ' + nKm(s.proxKm) : f > 0 ? 'Faltan ' + nKm(f) : f === 0 ? 'Toca ya' : 'Te pasaste ' + nKm(-f),
      fecha: s.fechaKm && f > 0 ? s.fechaKm : null, km: s.proxKm,
      fraccion: kmHoy != null && s.ultimo.km != null ? (kmHoy - s.ultimo.km) / rec.cadaKm : 0,
    });
  }
  if (s.proxFecha) {
    const d = s.faltaDias, total = s.ultimo ? diasEntre(s.ultimo.fecha, s.proxFecha) : 0;
    opciones.push({
      titulo: d > 1 ? 'En ' + d + ' días' : d === 1 ? 'Mañana' : d === 0 ? 'Hoy' : d === -1 ? 'Era ayer' : 'Hace ' + -d + ' días',
      fecha: s.proxFecha, km: null, fraccion: !s.ultimo ? 0 : total > 0 ? diasEntre(s.ultimo.fecha, hoy) / total : 1,
    });
  }
  if (!opciones.length) return null;
  const elegida = opciones.reduce((a, b) => (b.fraccion > a.fraccion ? b : a));
  return { ...elegida, fraccion: Math.max(0, Math.min(1, elegida.fraccion)) };
}

// La fecha que toca (para la línea de 7 días y los avisos): pospuesto → hasta; si no, empieza, la fecha o la de los km
export function fechaQueToca(s) {
  if (s.estado === 'pospuesto') return s.hasta;
  return s.empieza || s.proxFecha || s.fechaKm || null;
}

// 🔥 Racha: días seguidos con un hecho (lo omitido no cuenta), hasta hoy (o hasta ayer si hoy aún no) y la mejor de siempre
export function rachaRecordatorio(rec, hoy = iso()) {
  const dias = [...new Set((rec.hechos || []).filter((h) => !h.omitido).map((h) => h.fecha).filter((f) => f <= hoy))].sort();
  let mejor = 0, corrida = 0, previo = null;
  for (const f of dias) { corrida = previo && diasEntre(previo, f) === 1 ? corrida + 1 : 1; mejor = Math.max(mejor, corrida); previo = f; }
  const ultimo = dias[dias.length - 1], vigente = ultimo && diasEntre(ultimo, hoy) <= 1;
  return { actual: vigente ? corrida : 0, mejor };
}

// 📅 Programar los que no tienen registro: el primero de cada uno, repartido para que no caigan el mismo día
// (cada 7 días o menos → en los próximos días; lo de meses → en los próximos 30). Los de km no: necesitan los km.
export function repartirInicios(lista, hoy = iso()) {
  const porSemana = lista.filter((x) => x.cadaDias && x.cadaDias <= 7), resto = lista.filter((x) => !porSemana.includes(x));
  const res = [];
  porSemana.forEach((x, k) => res.push({ x, empieza: sumarDias(hoy, 1 + (k % Math.max(1, x.cadaDias))) }));
  resto.forEach((x, k) => res.push({ x, empieza: sumarDias(hoy, 1 + Math.floor((k * 30) / resto.length)) }));
  return res;
}

const vehiculoDe = (rec, id) => (rec.vehiculos || []).find((v) => v.id === id) || null;

// ⏰ Avisos de los recordatorios con hora para el calendario del celular (registro.js → calendarioIcs, como «otros»):
// lo de todos los días se repite a diario, lo de un día fijo del mes cada mes y lo demás es un solo aviso el día que toca
export function avisosDeRecordatorios(rec, hoy = iso()) {
  return (rec.lista || []).filter((x) => /^\d{2}:\d{2}$/.test(x.hora || '') && !x.pausado).flatMap((x) => {
    const base = { id: 'rec-' + x.id, hora: x.hora, icono: x.icono || '🔔', nombre: x.nombre, texto: x.nota || x.nombre };
    if (x.diario) return [{ ...base, dias: null }];
    if (x.diaMes && !x.cadaKm) return [{ ...base, diaMes: x.diaMes, dias: null }];
    const fecha = fechaQueToca(estadoRecordatorio(x, vehiculoDe(rec, x.vehiculo), hoy));
    return fecha ? [{ ...base, fecha: fecha < hoy ? hoy : fecha, dias: null }] : [];
  });
}

// En la app: los que tienen hora, tocan hoy (tocaYa) y ya pasó su hora (avisos.js los muestra una vez por día)
export function recordatoriosParaAvisar(rec, ahora = new Date()) {
  const hoy = iso(ahora), min = ahora.getHours() * 60 + ahora.getMinutes();
  return (rec.lista || []).filter((x) => {
    if (!/^\d{2}:\d{2}$/.test(x.hora || '')) return false;
    const [h, m] = x.hora.split(':').map(Number);
    return min >= h * 60 + m && tocaYa(x, estadoRecordatorio(x, vehiculoDe(rec, x.vehiculo), hoy));
  });
}

// 🗓️ Los que tienen hora y tocan hoy, aunque su hora no haya pasado (para Mi día por horas, src/dia-horas.js)
export function recordatoriosConHoraHoy(rec, hoy = iso()) {
  return ((rec || {}).lista || []).filter((x) => /^\d{2}:\d{2}$/.test(x.hora || '') && !x.pausado && tocaYa(x, estadoRecordatorio(x, vehiculoDe(rec, x.vehiculo), hoy)))
    .map((x) => ({ id: x.id, hora: x.hora, icono: x.icono || '🔔', nombre: x.nombre }));
}

// ---------- Categoría, frecuencia y duplicados ----------
export const GRUPOS = { ...GRUPOS_PLANTILLA, otros: '❓ Por asignar' };
const grupoPorNombre = new Map(PLANTILLAS_RECORDATORIO.map((p) => [llano(p.nombre), p.grupo]));
// La categoría: la guardada; si no (los de antes), la de la plantilla con el mismo nombre; con vehículo, moto
export function grupoDe(x) {
  if (x.grupo && GRUPOS[x.grupo]) return x.grupo;
  const g = grupoPorNombre.get(llano(x.nombre));
  if (g) return g;
  return x.vehiculo || x.cadaKm ? 'moto' : 'otros';
}
export const FRECUENCIAS = { diario: 'Diario', semanal: 'Semanal', mensual: 'Mensual', meses: 'Cada pocos meses', anual: 'Anual', km: 'Por km', 'una-vez': 'Una vez', 'sin-fecha': 'Sin fecha' };
export function frecuenciaDe(x) {
  if (x.diario) return 'diario';
  if (x.unaVez) return 'una-vez';
  if (x.cadaKm) return 'km';
  if (x.fechaAnual || x.cadaMeses >= 12 || x.cadaDias >= 360) return 'anual';
  if (x.diaMes || x.cadaMeses === 1 || (x.cadaDias >= 28 && x.cadaDias <= 31)) return 'mensual';
  if (x.cadaDias && x.cadaDias <= 14) return 'semanal';
  if (x.cadaMeses || x.cadaDias) return 'meses';
  return 'sin-fecha';
}
// ✍️ Escribir uno propio: con el texto se adivina la categoría (palabras clave y, si no, las plantillas parecidas) y cada
// cuánto («cada 15 días», «mensual», «todos los días»…). Sin pista: «Por asignar» y cada 30 días, como la plantilla «Otro».
const PISTAS = [
  ['moto', /\bmoto|aceite|cadena|llanta|freno|bujia|kilometr|\bkm\b|clutch|guaya|carburador/],
  ['papeles', /\bsoat\b|tecno|pasaporte|cedula|licencia|declaracion|renta|\bdian\b|contrato|documento|papeles|visa|notaria|pico y placa/],
  ['pagos', /pagar|\bpago|cuota|factura|arriendo|tarjeta|banco|credito|prestamo|impuesto|predial|seguro|servicios|recibo|internet|celular|plan de datos|administracion|hipoteca|colegio|universidad|matricula|deuda|abono/],
  ['salud', /medic|doctor|tomar agua|hidrat|odonto|dentista|examen|laboratorio|pastilla|vitamina|vacuna|gafas|optometr|psicolog|terapia|fisio|eps\b|presion|tension|chequeo/],
  ['deporte', /\bgym\b|gimnasio|entren|futbol|partido|correr|trotar|nadar|natacion|bici|estirar|movilidad|rutina de ejercicio|ejercicio/],
  ['mascota', /perro|gato|mascota|veterinari|purga|desparasit|concentrado|arena del gato|peluquer.*(perro|gato)/],
  ['hogar', /limpiar|lavar|barrer|trapear|aspirar|ordenar|basura|sabanas|toallas|platos|bano|cocina|nevera|ropa|planchar/],
  ['casa', /filtro|planta|regar|bombillo|pintar|arreglar|reparar|plomer|electric|cerradura|extintor|fumig|jardin|mercado|compras/],
  ['digital', /contrasena|clave|backup|copia de seguridad|respaldo|nube|suscripcion|netflix|spotify|youtube|cripto|inversion|ahorro|cdt|bolsa|correo|actualizar (el )?(pc|celular|computador)/],
  ['personal', /cumple|llamar|visitar|mama|papa|abuel|herman|amig|leer|libro|meditar|diario|estudiar|curso|ingles|cortar(me)? el pelo|peluquer|barber|cita con/],
];
const ICONO_GRUPO = { pagos: '💳', moto: '🏍️', papeles: '📄', salud: '🩺', deporte: '⚽', casa: '🏠', hogar: '🧽', digital: '💻', personal: '🧍', mascota: '🐾', otros: '🔔' };
const NUM = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, diez: 10, doce: 12, quince: 15 };
function cadaCuanto(t) {
  if (/todos los dias|cada dia|diari|a diario|cada noche|cada manana/.test(t)) return { diario: true };
  const m = t.match(/cada (\d+|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|diez|doce|quince) (dia|semana|mes|ano)/);
  if (m) {
    const n = Number(m[1]) || NUM[m[1]] || 1;
    return m[2] === 'dia' ? { cadaDias: n } : m[2] === 'semana' ? { cadaDias: 7 * n } : m[2] === 'mes' ? { cadaMeses: n } : { cadaMeses: 12 * n };
  }
  if (/semanal|cada semana|los (lunes|martes|miercoles|jueves|viernes|sabados|domingos)/.test(t)) return { cadaDias: 7 };
  if (/quincena|quincenal/.test(t)) return { cadaDias: 15 };
  if (/mensual|cada mes|al mes\b|del mes\b/.test(t)) return { cadaMeses: 1 };
  if (/bimestr/.test(t)) return { cadaMeses: 2 };
  if (/trimestr/.test(t)) return { cadaMeses: 3 };
  if (/semestr/.test(t)) return { cadaMeses: 6 };
  if (/anual|cada ano|al ano\b|cumple/.test(t)) return { cadaMeses: 12 };
  return null;
}
// Quita del nombre lo de la frecuencia («Pagar el agua cada mes» → «Pagar el agua») y pone la mayúscula
function limpiarNombre(texto) {
  const n = String(texto || '').trim().replace(/\s+(cada|todos los|a diario|diariamente|semanalmente|mensualmente|anualmente)\b.*$/i, '').trim() || String(texto || '').trim();
  return n.charAt(0).toUpperCase() + n.slice(1);
}
export function adivinarRecordatorio(texto) {
  const t = llano(texto);
  if (!t) return null;
  let grupo = null, porQue = '';
  for (const [g, re] of PISTAS) { const m = t.match(re); if (m) { grupo = g; porQue = m[0].trim(); break; } }
  // Sin palabra clave: la plantilla que comparte una palabra larga (≥ 5 letras)
  if (!grupo) {
    const palabras = t.split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 5);
    const p = PLANTILLAS_RECORDATORIO.find((x) => x.grupo && x.nombre !== 'Otro' && palabras.some((w) => llano(x.nombre).includes(w)));
    if (p) { grupo = p.grupo; porQue = p.nombre; }
  }
  const frec = cadaCuanto(t);
  const g = grupo || 'otros';
  return { nombre: limpiarNombre(texto), icono: ICONO_GRUPO[g] || '🔔', grupo: g, porAsignar: !grupo, porQue, vehiculo: g === 'moto' ? 'moto' : '', cadaKm: 0,
    cadaMeses: (frec && frec.cadaMeses) || 0, cadaDias: frec ? frec.cadaDias || 0 : 30, ...(frec && frec.diario ? { diario: true, cadaDias: 1 } : {}), frecuenciaDicha: !!frec };
}

// ¿Ya tienes uno con ese nombre? (sin tildes ni mayúsculas)
export const yaExiste = (lista, nombre) => (lista || []).find((x) => llano(x.nombre) === llano(nombre)) || null;

// Orden de la lista: lo que toca primero; dentro de cada estado, los ⭐ importantes y luego lo más cercano
export const ORDEN_ESTADO = { pendiente: 0, vencido: 0, pronto: 1, pospuesto: 2, 'sin-dato': 3, 'al-dia': 4, programado: 5, pausado: 6 };
export function ordenarRecordatorios(filas) {
  const cuando = (s) => fechaQueToca(s) || '9999';
  return [...filas].sort((a, b) => ORDEN_ESTADO[a.s.estado] - ORDEN_ESTADO[b.s.estado] || (b.x.importante ? 1 : 0) - (a.x.importante ? 1 : 0) || cuando(a.s).localeCompare(cuando(b.s)));
}

// ---------- 📅 Próximos 7 días ----------
// Por día, de hoy a 6 días: recordatorios (lo vencido va en hoy), eventos, pagos de Finanzas y cumpleaños del círculo.
// Lo de todos los días no se repite en cada día: va como un número (diarios)
export function proximos7(est, hoy = iso()) {
  const fin = sumarDias(hoy, 6), dias = Array.from({ length: 7 }, (_, k) => ({ fecha: sumarDias(hoy, k), cosas: [] }));
  const poner = (fecha, cosa) => { const f = fecha < hoy ? hoy : fecha; if (f <= fin) dias[diasEntre(hoy, f)].cosas.push({ ...cosa, vencido: fecha < hoy }); };
  const r = est.recordatorios || { lista: [], eventos: [], vehiculos: [] };
  for (const x of r.lista || []) {
    if (x.diario) continue;
    const s = estadoRecordatorio(x, vehiculoDe(r, x.vehiculo), hoy), f = fechaQueToca(s);
    if (s.estado === 'pausado' || s.estado === 'sin-dato' || !f) continue;
    poner(f, { tipo: 'recordatorio', id: x.id, icono: x.icono || '🔔', nombre: x.nombre, importante: !!x.importante });
  }
  for (const x of r.eventos || []) {
    const s = estadoEvento(x, hoy);
    if (s.fecha && s.fecha >= hoy) poner(s.fecha, { tipo: 'evento', icono: x.icono || '🎟️', nombre: x.nombre + (x.hora ? ' · ' + x.hora : '') });
  }
  if (est.finanzas) for (const a of recordatoriosAutomaticos(est.finanzas, hoy)) poner(a.fecha, { tipo: 'pago', icono: a.tipo === 'cobro' ? '💰' : a.tipo === 'corte' ? '✂️' : '💸', nombre: a.nombre, monto: a.monto });
  for (const p of est.circulo || []) {
    const f = proximaAnual(p.cumple, hoy);
    if (f) poner(f, { tipo: 'cumple', icono: '🎂', nombre: 'Cumpleaños de ' + p.nombre });
  }
  const diarios = (r.lista || []).filter((x) => x.diario && !x.pausado).length;
  return { dias, diarios };
}

// ---------- 🕘 Historial: todo lo hecho, omitido y pospuesto, de lo más nuevo a lo más viejo ----------
export function historialRecordatorios(lista) {
  const filas = [];
  for (const x of lista || []) {
    const base = { id: x.id, icono: x.icono || '🔔', nombre: x.nombre, grupo: grupoDe(x) };
    for (const h of x.hechos || []) filas.push({ ...base, fecha: h.fecha, tipo: h.omitido ? 'omitido' : 'hecho', costo: h.costo || 0, km: h.km ?? null });
    for (const g of x.registro || []) if (g.tipo === 'pospuesto') filas.push({ ...base, fecha: g.fecha, tipo: 'pospuesto', hasta: g.hasta });
  }
  return filas.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// ---------- 📊 Estadísticas: solo con datos reales ----------
// Semana = los últimos 7 días; mes = los últimos 30. Diarios: días hechos de los posibles (desde que existe el primero
// de sus registros o desde hace 7/30 días). Categoría descuidada: la que tiene más vencidos y sin empezar (mínimo 2).
export function estadisticasRecordatorios(rec, hoy = iso()) {
  const lista = rec.lista || [], hechos = historialRecordatorios(lista);
  const entre = (desde, tipo) => hechos.filter((h) => h.fecha > desde && h.fecha <= hoy && h.tipo === tipo).length;
  const semana = sumarDias(hoy, -7), mes = sumarDias(hoy, -30);
  const estados = lista.map((x) => ({ x, s: estadoRecordatorio(x, vehiculoDe(rec, x.vehiculo), hoy) }));
  const diarios = lista.filter((x) => x.diario && !x.pausado);
  const cumplidos = (desde) => {
    let hechosD = 0, posibles = 0;
    for (const x of diarios) {
      const primero = (x.hechos || []).map((h) => h.fecha).sort()[0];
      const inicio = primero && primero > desde ? sumarDias(primero, -1) : desde;
      posibles += Math.max(0, diasEntre(inicio, hoy));
      hechosD += new Set((x.hechos || []).filter((h) => !h.omitido && h.fecha > inicio && h.fecha <= hoy).map((h) => h.fecha)).size;
    }
    return posibles ? Math.round((hechosD / posibles) * 100) : null;
  };
  // Serie de 8 semanas (de la más vieja a esta): cuántos hechos hubo cada semana
  const serie = Array.from({ length: 8 }, (_, k) => {
    const hasta = sumarDias(hoy, -7 * (7 - k)), desde = sumarDias(hasta, -7);
    return hechos.filter((h) => h.tipo === 'hecho' && h.fecha > desde && h.fecha <= hasta).length;
  });
  const porGrupo = {};
  for (const { x, s } of estados) {
    const g = grupoDe(x), c = (porGrupo[g] ||= { grupo: g, total: 0, atrasados: 0, sinEmpezar: 0, alDia: 0 });
    c.total++;
    if (s.estado === 'vencido') c.atrasados++;
    if (s.estado === 'sin-dato') c.sinEmpezar++;
    if (s.estado === 'al-dia' || s.estado === 'programado') c.alDia++;
  }
  const descuidada = Object.values(porGrupo).filter((c) => c.atrasados + c.sinEmpezar >= 2).sort((a, b) => (b.atrasados + b.sinEmpezar) / b.total - (a.atrasados + a.sinEmpezar) / a.total)[0] || null;
  const semanasConRegistros = new Set(hechos.map((h) => Math.floor(diasEntre(h.fecha, hoy) / 7))).size;
  const vencidos = estados.filter(({ s }) => s.estado === 'vencido').length;
  const sugerencias = [];
  if (descuidada) sugerencias.push((GRUPOS[descuidada.grupo] || descuidada.grupo) + ': ' + descuidada.alDia + ' de ' + descuidada.total + ' al día' + (descuidada.sinEmpezar ? '; programa los ' + descuidada.sinEmpezar + ' sin empezar' : '; ponte al día con los ' + descuidada.atrasados + ' atrasados'));
  const pctMes = cumplidos(mes);
  if (pctMes != null && pctMes < 70) sugerencias.push('Lo de todos los días: ' + pctMes + ' % del mes. Ponle hora a los diarios para que te avise');
  const omitidosMes = entre(mes, 'omitido');
  if (omitidosMes >= 3) sugerencias.push(omitidosMes + ' omitidos en el mes: si uno se omite siempre, cámbiale la frecuencia o pausa');
  return {
    semana: { hechos: entre(semana, 'hecho'), omitidos: entre(semana, 'omitido'), diarios: cumplidos(semana) },
    mes: { hechos: entre(mes, 'hecho'), omitidos: omitidosMes, diarios: pctMes },
    vencidos, serie, descuidada, sugerencias: sugerencias.slice(0, 2), suficiente: semanasConRegistros >= 2,
  };
}
