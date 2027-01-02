// 🎯 Una sola decisión por ejercicio: junta la meta de hoy (metaDe en peso-hoy.js: descarga, semáforo, plan de cuidado,
// vuelta suave, tope por fase, salto del equipo, peso corporal) con el veredicto (src/veredicto.js) y el nivel de
// estancamiento (src/gym.js nivelEstancamiento) y devuelve qué hacer, con cuánto, por qué y qué tan seguro.
// Sin DOM, para probarlo. Lo pinta GymDecision.tsx en cada fila del Gym. El motor es de reglas: no necesita la IA.
// También: qué hacer en la siguiente serie (siguienteSerie) y si cumpliste lo recomendado (cumplimiento).
import { numero, formatoPeso, repsDe, nivelEstancamiento, rirDeSerie } from './gym.js';
import { planBSiguiente } from './maquinas-tope.js';

export const VERSION_DECISION = 1;
// accion → icono y título. No depende solo del color: cada una lleva icono y texto
export const ACCIONES = {
  sube: { icono: '⬆️', titulo: 'Sube' },
  reps: { icono: '➕', titulo: 'Suma reps' },
  mantener: { icono: '➖', titulo: 'Mantén' },
  atencion: { icono: '⚠️', titulo: 'Atención' },
  baja: { icono: '⬇️', titulo: 'Baja' },
  descarga: { icono: '🔻', titulo: 'Descarga' },
  cuidado: { icono: '🛡️', titulo: 'Cuida' },
  vuelta: { icono: '🦵', titulo: 'Vuelta suave' },
  sinDatos: { icono: '⚪', titulo: 'Sin datos' },
};
// RIR objetivo por acción (reps que deben quedar en reserva)
const RIR = { descarga: [3, 4], cuidado: [2, 3], vuelta: [2, 3], baja: [2, 3], sube: [1, 2], reps: [1, 2], mantener: [1, 2], atencion: [1, 2], sinDatos: [2, 3] };

const textoUlt = (ult) => {
  const p = numero(ult && ult.peso), r = repsDe(ult && ult.reps);
  return (p != null ? formatoPeso(p) + ' ' + ((ult && ult.unidad) || 'kg') : 'sin peso') + (r.length ? ' × ' + r.join(' ') : '');
};

// fila: { tipo, series, min, max, descanso, fallo, unidad }; ult: último registro; meta: la de metaDe (o null);
// ver: el veredicto (o null); hist: historial hasta la semana anterior; paso: salto del equipo; corporal: peso corporal
export function decisionEjercicio({ fila, ult = null, meta = null, ver = null, hist = [], paso = 2.5, corporal = false }) {
  if (!fila || fila.unidad === 's') return null;
  const nivel = nivelEstancamiento(hist || []), base = { version: VERSION_DECISION, reps: { min: fila.min, max: fila.max }, descanso: fila.descanso || null, corporal, tipoSerie: fila.tipo || 'Series' };
  const pesoAntes = numero(ult && ult.peso), u = (meta && meta.unidad) || (ult && ult.unidad) || 'kg';
  // ⚪ Ejercicio nuevo o sin peso anotado: no se inventa un peso
  if (!ult || !meta) {
    const porque = corporal ? 'Primera vez: haz las reps que salgan limpias, dejando 2 en reserva, y desde ahí sumas.'
      : 'Primera vez: elige un peso con el que hagas ' + fila.min + (fila.max > fila.min ? '-' + fila.max : '') + ' reps dejando 2 en reserva. Con eso te digo cuánto la próxima.';
    return { ...base, accion: 'sinDatos', ...ACCIONES.sinDatos, peso: null, pesoAntes, unidad: u, texto: '', porque, factores: ult ? ['Sin peso anotado la última vez'] : ['Sin registros de este ejercicio'],
      nivel: null, sinAvanzar: 0, confianza: 'baja', planB: '', rir: rango(RIR.sinDatos), diferencia: null, pct: null };
  }
  // Prioridad fija: descarga > vuelta suave > plan de cuidado > semáforo > baja > sube > atención > reps > mantener
  const cuidado = meta.cuidado && meta.cuidado.nivel && meta.cuidado.nivel !== 'verde';
  let accion = meta.descarga || meta.liviano ? 'descarga' : meta.vuelta ? 'vuelta' : meta.plan || cuidado ? 'cuidado'
    : meta.mini ? 'mantener' : ver && ver.tipo === 'baja' && !meta.sube ? 'baja' : meta.sube ? 'sube' : ver && ver.tipo === 'igual' ? 'atencion' : null;
  if (!accion) {
    const antes = repsDe(ult.reps), metas = meta.series || [meta.reps];
    const sumaAntes = antes.reduce((a, b) => a + b, 0), sumaMeta = metas.reduce((a, b) => a + b, 0);
    accion = sumaMeta > sumaAntes ? 'reps' : 'mantener';
  }
  let peso = meta.peso != null ? meta.peso : pesoAntes, texto = meta.texto || '', porque = meta.motivo || '';
  if (accion === 'baja') {
    peso = ver.peso;
    texto = formatoPeso(peso) + ' ' + u + ' × ' + fila.min + (fila.max > fila.min ? '-' + fila.max : '');
    porque = ver.texto;
  } else if (accion === 'atencion') porque = (porque ? porque + ' ' : '') + ver.texto;
  const diferencia = pesoAntes != null && peso != null ? Math.round((peso - pesoAntes) * 100) / 100 : null;
  const pct = diferencia != null && pesoAntes > 0 ? Math.round((diferencia / pesoAntes) * 1000) / 10 : null;
  // Qué se usó para decidir
  const factores = ['Último: ' + textoUlt(ult)];
  if (ver && ver.mismo && ver.mismo.entrenos >= 2) factores.push(ver.mismo.entrenos + ' entrenos con ' + formatoPeso(ver.mismo.peso) + ' ' + (ver.mismo.unidad || u));
  if (nivel) factores.push('📶 ' + nivel.nombre + (nivel.semanas ? ' · ' + nivel.semanas + ' entreno' + (nivel.semanas > 1 ? 's' : '') + ' sin superar tu mejor marca' : ''));
  const conRir = ult.rir != null || (Array.isArray(ult.rirs) && ult.rirs.some((x) => x != null));
  factores.push(conRir ? 'Reserva anotada: ' + (Array.isArray(ult.rirs) ? ult.rirs.map((x) => (x == null ? '—' : x)).join(' · ') : ult.rir) : 'Sin reserva (RIR) anotada');
  if (cuidado) factores.push('🛡️ Semáforo en ' + meta.cuidado.nivel);
  if (meta.plan) factores.push('🛡️ Plan de cuidado: ' + meta.plan);
  if (corporal) factores.push('🤸 Peso corporal: se avanza con reps');
  if (meta.saltoGrande) factores.push('⚖️ Salto del equipo: ' + formatoPeso(meta.saltoGrande) + ' ' + u);
  else if (accion === 'sube' || accion === 'baja') factores.push('⚖️ Salto del equipo: ' + formatoPeso(u === 'discos' ? 0.5 : paso) + ' ' + u);
  if (/🎚️/.test(porque)) factores.push('🎚️ Tope de subidas por la fase de la comida');
  // Confianza: cuántos entrenos comparables hay y si se sabe la reserva
  const n = (hist || []).length, confianza = n >= 3 && conRir ? 'alta' : n >= 2 || (n >= 1 && conRir) ? 'media' : 'baja';
  let planB = accion === 'sube' ? 'Si con ' + formatoPeso(peso) + ' ' + u + ' no llegas a ' + fila.min + ', vuelve a ' + formatoPeso(pesoAntes) + ' y suma 1 rep.'
    : accion === 'baja' ? 'Si te sale fácil (3 o más en reserva), la próxima vuelves a ' + formatoPeso(pesoAntes) + '.'
    : corporal ? 'Si ya sale fácil, baja en 3 segundos o haz 1 segundo de pausa abajo: el peso no cambia.'
    : meta.saltoGrande ? 'Con discos chicos o una placa de media, sube antes con un salto menor.'
    : accion === 'reps' || accion === 'mantener' ? 'Si hoy no llegas, repite lo de la última vez: también cuenta.' : '';
  if (meta.mini) { planB = 'Si no llegas a las reps, para ahí: en el minicut no se busca el fallo.'; factores.push('⚡ Minicut: menos series, mismo peso'); }
  // 🏋️ La máquina no da más: el peso de hoy ya es el tope. El avance es menos descanso o bajar lento, y el plan B es el paso de después.
  const topeMaquina = meta.topeMaquina || null;
  if (topeMaquina) {
    if (topeMaquina.descanso) base.descanso = topeMaquina.descanso;
    planB = planBSiguiente(topeMaquina);
    factores.push('🏋️ La máquina no da más peso');
  }
  return { ...base, accion, ...ACCIONES[accion], peso, pesoAntes, unidad: u, texto, porque, factores, nivel: nivel ? nivel.nivel : null,
    sinAvanzar: nivel ? nivel.semanas : 0, confianza, planB, topeMaquina, rir: rango(meta.mini && accion === 'mantener' ? RIR.cuidado : RIR[accion]), diferencia, pct, seriesMeta: meta.series || null, repsMeta: meta.reps || null };
}
const rango = ([min, max]) => ({ min, max });

// 🔁 Durante el entreno, tras cada serie: qué hacer en la siguiente. Solo opina con la reserva (RIR) de esa serie.
// El registro guarda un solo peso por ejercicio: aquí no se cambia el peso a mitad del ejercicio (dañaría el historial);
// se ajustan las reps o el descanso y el peso nuevo queda para la próxima vez. Una bajada normal entre series no alarma
// mini: en el ⚡ minicut se dejan 2-3 en reserva, así que no pide apretar más
export function siguienteSerie({ fila, reg, paso = 2.5, corporal = false, mini = false }) {
  if (!fila || fila.unidad === 's' || !reg) return null;
  const reps = repsDe(reg.reps), n = reps.length;
  if (!n || n >= (fila.series || 1)) return null;
  const ult = reps[n - 1], r = rirDeSerie(reg, n - 1), p = numero(reg.peso), u = reg.unidad || 'kg', salto = u === 'discos' ? 0.5 : paso;
  if (r == null) return null;
  if (!mini && ult >= fila.max + 2 && r >= 3 && !fila.fallo) {
    if (corporal) return { tipo: 'mas', icono: '💪', texto: 'Te sobraban reps: en la siguiente ve por ' + ult + ' o más, bajando en 3 segundos.' };
    return { tipo: 'mas', icono: '💪', texto: 'Te sobraban ' + (r >= 4 ? '4 o más' : r) + ' con ' + ult + ' reps: en la siguiente ve hasta dejar solo 1-2 en reserva.'
      + (p != null ? ' La próxima vez, ' + formatoPeso(Math.round((p + salto) * 100) / 100) + ' ' + u + '.' : '') };
  }
  if (ult < fila.min && r <= 0) {
    return { tipo: 'descansa', icono: '⏱', texto: 'Quedaste en ' + ult + ' sin reserva: descansa 60 s más antes de la siguiente. Si tampoco llegas a ' + fila.min + ', para aquí'
      + (!corporal && p != null ? ' y la próxima vez prueba ' + formatoPeso(Math.max(0, Math.round((p - salto) * 100) / 100)) + ' ' + u : '') + '.' };
  }
  return null;
}

// 📸 La foto de lo recomendado que se guarda en el registro al anotar la primera serie (reg.meta)
export const fotoDecision = (d) => (d && d.accion !== 'sinDatos' && d.peso != null ? { accion: d.accion, peso: d.peso, reps: d.seriesMeta || (d.repsMeta != null ? [d.repsMeta] : null), v: VERSION_DECISION } : null);

// ✓ Lo hecho contra lo recomendado: 'cumplido' (llegaste), 'pasado' (más reps o más peso), 'debajo' o 'otroPeso'
export function cumplimiento(reg, fila) {
  const m = reg && reg.meta, reps = repsDe(reg && reg.reps), peso = numero(reg && reg.peso);
  if (!m || !reps.length || m.peso == null) return null;
  if (peso != null && peso < m.peso - 0.01) return { estado: 'otroPeso', texto: 'Usaste menos peso (' + formatoPeso(peso) + ' de ' + formatoPeso(m.peso) + ')' };
  const meta = m.reps && m.reps.length ? m.reps : null;
  if (!meta) return { estado: peso > m.peso + 0.01 ? 'pasado' : 'cumplido', texto: 'Hecho' };
  const objetivo = meta.length === 1 && reps.length > 1 ? reps.map(() => meta[0]) : meta;
  const hecho = reps.reduce((a, b) => a + b, 0), plan = objetivo.reduce((a, b) => a + b, 0);
  if (peso > m.peso + 0.01 || hecho > plan) return { estado: 'pasado', texto: 'Te pasaste de lo recomendado' };
  if (hecho >= plan && reps.length >= objetivo.length) return { estado: 'cumplido', texto: 'Cumpliste lo recomendado' };
  return { estado: 'debajo', texto: 'Quedaste ' + (plan - hecho) + ' rep' + (plan - hecho > 1 ? 's' : '') + ' por debajo' };
}
// Resumen del día: de los que tenían recomendación guardada, cuántos cumpliste
export function resumenCumplimiento(items) {
  const l = items.map((x) => x && x.c).filter(Boolean);
  const cuenta = (e) => l.filter((x) => x.estado === e).length;
  return { total: l.length, cumplidos: cuenta('cumplido') + cuenta('pasado'), pasados: cuenta('pasado'), debajo: cuenta('debajo') + cuenta('otroPeso') };
}
