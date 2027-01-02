// Reglas del registro del gym (sin pantalla, para poder probarlas): series hechas, colores, peso sugerido y resúmenes.
import { OBJETIVOS } from './datos_iniciales.js';
import { iso, lunesDe, sumarDias } from './fechas.js';

// ---------- ⏱ Cuánto duró el entreno de un día: fuerza y cardio por separado ----------
// Fuerza: dias[fecha].entreno = { dia, inicio, fin?, ultimo? }, en la fecha en que se entrenó (se busca en los 7 días de
// esa semana el que es de este día de la rutina). Si quedó abierto en un día que ya pasó, se cierra 5 min después de la
// última serie, como el cierre automático. Cardio: su propio cronómetro en el registro "cardio@día" ({ inicio, fin });
// sus minutos son los anotados (el cronómetro los llena al terminar, y se pueden corregir)
const minutos = (a, b) => Math.max(0, Math.round((b - a) / 60000));
// Lo que se cruzan dos tramos [a1, b1] y [a2, b2], en ms
const cruce = (a1, b1, a2, b2) => Math.max(0, Math.min(b1, b2) - Math.max(a1, a2));
// Separado y completo: fuerza y cardio por separado (la fuerza NO cuenta el rato en que corría el cardio, p. ej. si
// tocaste "↺ Seguir" en fuerza después del cardio), total = fuerza + cardio, y "en el gym" = de la primera hora de
// inicio a la última de fin (con lo que hubo entre uno y otro)
export function tiemposDia(d, sem, estado, ahora = Date.now()) {
  const hoy = iso(new Date(ahora)), lunes = lunesDe(sem);
  const c = d.cardio ? ((estado.semanas || {})[sem] || {})[claveCardio(d)] || {} : {};
  const cEnCurso = !!(c.inicio && !c.fin), cMin = c.min != null && c.min !== '' ? Number(c.min) : c.inicio ? minutos(c.inicio, c.fin || ahora) : null;
  const cardio = cMin != null || c.inicio ? { inicio: c.inicio || null, fin: c.fin || (cEnCurso ? ahora : null), enCurso: cEnCurso, min: cMin || 0 } : null;
  let fuerza = null;
  for (let k = 0; k < 7 && !fuerza; k++) {
    const f = sumarDias(lunes, k), x = ((estado.dias || {})[f] || {}).entreno;
    if (x && x.dia === d.id && x.inicio) {
      const enCurso = !x.fin && f === hoy, fin = x.fin || (enCurso ? ahora : (x.ultimo || x.inicio) + 5 * 60000);
      const menos = cardio && cardio.inicio && cardio.fin ? cruce(x.inicio, fin, cardio.inicio, cardio.fin) : 0;
      const ms = Math.max(0, fin - x.inicio - menos);
      fuerza = { fecha: f, inicio: x.inicio, fin, enCurso, ms, min: Math.round(ms / 60000) };
    }
  }
  const total = fuerza || cardio ? (fuerza ? fuerza.min : 0) + (cardio ? cardio.min : 0) : null;
  // Completo: solo si hay los dos con horas (si no, es igual al total)
  let gym = null;
  if (fuerza && cardio && cardio.inicio && cardio.fin) {
    const desde = Math.min(fuerza.inicio, cardio.inicio), hasta = Math.max(fuerza.fin, cardio.fin);
    gym = { inicio: desde, fin: hasta, min: minutos(desde, hasta) };
  }
  return { fuerza, cardio, total, gym };
}
// Cada serie anotada hoy mueve el contador de fuerza. Si pasaron más de 90 min sin anotar nada:
//  · lo de antes eran pocas series (menos de 5: una anotación suelta, p. ej. de madrugada) → el contador vuelve a empezar ahora
//  · lo de antes era un entreno de verdad → ese queda cerrado 5 min después de su última serie, y anotar o corregir
//    algo más tarde ya no lo alarga
// n: series anotadas en ese bloque (los contadores viejos no lo tienen y se toman como entreno de verdad)
export const SERIES_ENTRENO = 5;
export function anotarEnEntreno(x, dia, ahora = Date.now(), quieto = 90 * 60000) {
  const nuevo = () => ({ dia, inicio: ahora, ultimo: ahora, n: 1 });
  if (!x) return nuevo();
  const pocas = (x.n ?? SERIES_ENTRENO) < SERIES_ENTRENO, ultimo = x.ultimo || x.inicio;
  if (x.fin) return ahora - x.fin > quieto && pocas ? nuevo() : x;
  if (ahora - ultimo > quieto) return pocas ? nuevo() : { ...x, fin: ultimo + 5 * 60000 };
  return { ...x, ultimo: ahora, n: (x.n ?? SERIES_ENTRENO) + 1 };
}
// ---------- ⏱ Tiempo de cada ejercicio ----------
// Cada serie anotada en vivo guarda su hora en el registro: reg.horas[i] = ms (null si se escribió después, sin hora).
// antes y ahora: cuántas series había y cuántas hay; t: la hora de las nuevas (null = sin hora). null si no queda ninguna hora
export function anotarHoras(horas, antes, ahora, t = Date.now()) {
  const h = (Array.isArray(horas) ? horas : []).slice(0, ahora);
  while (h.length < Math.min(antes, ahora)) h.push(null);
  while (h.length < ahora) h.push(t ?? null);
  return h.some((x) => x != null) ? h : null;
}
// Cuánto tomó cada ejercicio del día: desde la última serie del ejercicio anterior (o el inicio del entreno) hasta su
// última serie, con lo de montar y los descansos. Si antes no hubo nada cercano (más de 20 min), cuenta desde su primera
// serie (aproximado). descanso: el promedio entre sus series, en segundos (sin pausas de más de 15 min).
// regs: los registros de la semana (semanas[sem]). Devuelve { ejId: { inicio, fin, ms, series, descanso, aproximado } }
const PREVIO_MAX = 20 * 60000, PAUSA_MAX = 15 * 60000;
export function tiemposEjercicios(ejercicios, regs, inicioEntreno = null) {
  const marcas = [];
  for (const ej of ejercicios || []) for (const f of ej.filas || []) for (const [k, r] of Object.entries(regs || {})) {
    if ((k === f.id || k.startsWith(f.id + '@')) && r && Array.isArray(r.horas)) for (const t of r.horas) if (t) marcas.push([t, ej.id, f.descanso || null]);
  }
  marcas.sort((a, b) => a[0] - b[0]);
  const salida = {};
  for (const ej of ejercicios || []) {
    const propias = marcas.filter((m) => m[1] === ej.id), mias = propias.map((m) => m[0]);
    if (!mias.length) continue;
    const primera = mias[0], fin = mias[mias.length - 1], previa = marcas.filter((m) => m[0] < primera && m[1] !== ej.id).pop();
    let desde = previa ? previa[0] : inicioEntreno;
    if (!desde || desde > primera || primera - desde > PREVIO_MAX) desde = null;
    const pausas = mias.slice(1).map((t, i) => t - mias[i]).filter((g) => g > 0 && g <= PAUSA_MAX);
    // Cada descanso con el plan de la serie que lo antecede (el top set descansa más que el back-off)
    const conPlan = propias.slice(1).map((m, i) => ({ seg: Math.round((m[0] - propias[i][0]) / 1000), plan: propias[i][2] })).filter((x) => x.seg > 0 && x.seg * 1000 <= PAUSA_MAX);
    const plan = conPlan.length && conPlan.every((x) => x.plan === conPlan[0].plan) ? conPlan[0].plan : null;
    salida[ej.id] = { inicio: desde ?? primera, fin, ms: fin - (desde ?? primera), series: mias.length, aproximado: desde == null,
      descanso: pausas.length ? Math.round(pausas.reduce((x, y) => x + y, 0) / pausas.length / 1000) : null,
      descansos: conPlan, plan };
  }
  return salida;
}
// ---------- ⏱ Los números del entreno de un día: tiempos y conteos ----------
// Con la hora de cada serie: cuánto estuviste entrenando (de la primera a la última serie), cuánto descansando entre series
// del mismo ejercicio (y cuántos descansos se pasaron más de 30 s del plan), cuánto en cambiar de ejercicio, y el ritmo
// (series por hora, kg por minuto). Los conteos (series, reps, kg levantados, ejercicios) cuentan todo lo anotado, con hora
// o sin ella. Las pausas de más de 15 min no cuentan como descanso. kg: solo lo anotado en kg (los discos no se suman)
export function numerosDia(ejercicios, regs) {
  const marcas = [];
  let series = 0, reps = 0, kg = 0, conSeries = 0;
  for (const ej of ejercicios || []) {
    let delEj = 0;
    for (const f of ej.filas || []) for (const [k, r] of Object.entries(regs || {})) {
      if (!(k === f.id || k.startsWith(f.id + '@')) || !r) continue;
      const rs = repsDe(r.reps), peso = r.unidad === 'discos' ? null : numero(r.peso);
      series += rs.length; delEj += rs.length;
      for (const n of rs) { reps += n; if (peso) kg += peso * n; }
      (r.horas || []).forEach((t, i) => { if (t) marcas.push({ t, ej: ej.id, plan: f.descanso || null, reps: rs[i] || 0, kg: peso && rs[i] ? peso * rs[i] : 0 }); });
    }
    if (delEj) conSeries++;
  }
  marcas.sort((a, b) => a.t - b.t);
  let descansoMs = 0, descansos = 0, pasados = 0, cambioMs = 0, cambios = 0, pausas = 0;
  for (let i = 1; i < marcas.length; i++) {
    const g = marcas[i].t - marcas[i - 1].t;
    if (g <= 0) continue; // varias series anotadas de una vez
    if (g > PAUSA_MAX) { pausas++; continue; }
    if (marcas[i].ej === marcas[i - 1].ej) { descansoMs += g; descansos++; if (marcas[i - 1].plan && g / 1000 > marcas[i - 1].plan + 30) pasados++; }
    else { cambioMs += g; cambios++; }
  }
  const trabajoMs = marcas.length > 1 ? marcas[marcas.length - 1].t - marcas[0].t : 0;
  const kgConHora = marcas.reduce((n, m) => n + m.kg, 0);
  return {
    series, reps, kg: Math.round(kg), ejercicios: conSeries, conHora: marcas.length,
    trabajoMs, descansoMs, descansos, descansoMedio: descansos ? Math.round(descansoMs / descansos / 1000) : null, pasados,
    cambioMs, cambios, cambioMedio: cambios ? Math.round(cambioMs / cambios / 1000) : null, pausas,
    seriesHora: trabajoMs >= 10 * 60000 ? Math.round((marcas.length / (trabajoMs / 3600000)) * 10) / 10 : null,
    kgMinuto: trabajoMs >= 10 * 60000 && kgConHora ? Math.round(kgConHora / (trabajoMs / 60000)) : null,
  };
}

// "8 min", "menos de 1 min" · y los segundos como "2:05"
export const minutosTexto = (ms) => (ms < 60000 ? 'menos de 1 min' : Math.round(ms / 60000) + ' min');
export const mmss = (seg) => Math.floor(seg / 60) + ':' + String(seg % 60).padStart(2, '0');

// Un entreno de fuerza de más de 3 horas casi seguro es un error del contador: se ofrece corregir las horas
export const ENTRENO_RARO = 180;
// "1 h 42 min" o "45 min"
export const duracion = (min) => (min >= 60 ? Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + (min % 60) + ' min' : '') : min + ' min');
// La línea para WhatsApp (texto e imagen): "⏱ Fuerza 1 h 12 min · 🏃 Cardio 30 min · Total 1 h 42 min"
// (+ " (en el gym 1 h 55 min)" si entre la fuerza y el cardio hubo 5 min o más de otra cosa)
export function lineaTiempos(t) {
  if (!t.fuerza && !t.cardio) return '';
  const partes = [];
  if (t.fuerza) partes.push('⏱ Fuerza ' + duracion(t.fuerza.min) + (t.fuerza.enCurso ? ' (en curso)' : ''));
  if (t.cardio) partes.push('🏃 Cardio ' + duracion(t.cardio.min) + (t.cardio.enCurso ? ' (en curso)' : ''));
  if (t.fuerza && t.cardio) partes.push('Total ' + duracion(t.total) + (t.gym && t.gym.min - t.total >= 5 ? ' (en el gym ' + duracion(t.gym.min) + ')' : ''));
  return partes.join(' · ');
}

// Cardio de cada día: se guarda por semana con la clave "cardio@idDía"
export const CAMPOS_CARDIO = [
  ['min', 'Minutos', '1'], ['vel', 'Velocidad', '0.1'], ['incl', 'Inclinación', '0.5'], ['fc', 'FC promedio', '1'],
  ['fcMax', 'FC máxima', '1'], ['km', 'Distancia (km)', '0.01'], ['kcal', 'Calorías', '1'],
];
export const claveCardio = (d) => 'cardio@' + d.id;
export const hayCardio = (c) => c && CAMPOS_CARDIO.some(([k]) => c[k] != null && c[k] !== '');
// Atajo del día: caminar 30 min entre 3,5 y 4, inclinación 15. La velocidad guardada es el inicio del rango (3,5);
// el hasta 4 queda en la nota, porque el campo de velocidad es un solo número.
export const CAMINADA = { min: 30, vel: 3.5, velHasta: 4, incl: 15, nombre: 'Caminada 30 min', nota: 'velocidad 3,5–4' };
const numTexto = (v) => String(v).replace('.', ',');
export function textoCaminada(c = CAMINADA) {
  const vel = c.velHasta != null && c.velHasta !== c.vel ? numTexto(c.vel) + '–' + numTexto(c.velHasta) : numTexto(c.vel);
  return c.min + ' min · velocidad ' + vel + ' · inclinación ' + numTexto(c.incl);
}
export const caminadaPuesta = (reg) => !!reg && Number(reg.min) === CAMINADA.min && Number(reg.vel) === CAMINADA.vel && Number(reg.incl) === CAMINADA.incl;

// "press banca 4×6-8 pecho" → nombre, esquema y músculo. Sin esquema reconocible, null.
const TROZO_ESQUEMA = '(?:(?:top|back-?off)\\s+)?\\d+\\s*[×x]\\s*\\d+(?:\\s*-\\s*\\d+)?(?:\\s*(?:min|s))?(?:\\s*(?:\\+|al)\\s+fallo)?';
const RE_LINEA = new RegExp('^(.+?)\\s+(' + TROZO_ESQUEMA + '(?:\\s*·\\s*' + TROZO_ESQUEMA + ')*)\\s*(.*)$', 'i');
export function lineaDeEjercicio(texto) {
  const t = String(texto || '').trim().replace(/\s+/g, ' ');
  const m = t.match(RE_LINEA);
  if (!m || !m[1].trim()) return null;
  const esquema = m[2].replace(/x/gi, '×').replace(/\s*×\s*/g, '×').replace(/\s*-\s*/g, '-').replace(/\s*·\s*/g, ' · ').replace(/\s+/g, ' ').trim();
  return { nombre: m[1].trim(), esquema, musculo: m[3].trim() };
}

export function textoCardio(c) {
  if (!hayCardio(c)) return '';
  const n = (v) => String(v).replace('.', ',');
  return [c.min != null && c.min !== '' ? c.min + ' min' : '', c.vel ? 'vel ' + n(c.vel) : '', c.incl != null && c.incl !== '' ? 'incl ' + n(c.incl) : '',
    c.fc ? 'FC ' + c.fc + (c.fcMax ? ' (máx ' + c.fcMax + ')' : '') : c.fcMax ? 'FC máx ' + c.fcMax : '', c.km ? n(c.km) + ' km' : '', c.kcal ? c.kcal + ' kcal' : '']
    .filter(Boolean).join(' · ');
}

// "10 9 8" -> [10, 9, 8]. Las reps se guardan siempre como texto; aquí solo se cuentan.
export function repsDe(texto) {
  return (String(texto || '').match(/\d+(?:[.,]\d+)?/g) || []).map((n) => Number(n.replace(',', '.')));
}

// vacio (gris) · falta (amarillo) · completo (verde) · sube (azul: tope del rango en todas las series hechas, también las de más)
export function estadoFila(fila, reg) {
  const reps = repsDe(reg && reg.reps), hechas = reps.length;
  let color = 'vacio';
  if (hechas) color = hechas < fila.series ? 'falta' : !fila.mini && reps.every((n) => n >= fila.max) ? 'sube' : 'completo';
  return { hechas, plan: fila.series, color };
}

// Bajón dentro del ejercicio: la última serie cayó 30 % o más frente a la primera y todavía faltan series.
// Con eso el músculo ya recibió el estímulo; seguir solo suma cansancio
export function bajonReps(fila, reg) {
  const reps = repsDe(reg && reg.reps);
  if (reps.length < 2 || reps.length >= fila.series) return null;
  const de = reps[0], a = reps[reps.length - 1];
  return de > 0 && a <= de * 0.7 ? { de, a, caida: (de - a) / de } : null;
}

// ---------- RIR (reps en reserva) serie por serie ----------
// reg.rirs = [n | null, …], una por serie hecha. reg.rir sigue siendo el de la última serie anotada (lo leen el motor,
// el análisis y las pantallas viejas). Un registro viejo con solo reg.rir vale como el de su última serie
export function rirDeSerie(reg, k) {
  const n = repsDe(reg && reg.reps).length;
  if (!reg || k < 0 || k >= n) return null;
  if (Array.isArray(reg.rirs)) return reg.rirs[k] ?? null;
  return k === n - 1 && reg.rir != null ? reg.rir : null;
}
// Pone el RIR de la serie k (por defecto la última hecha). Tocar el mismo número no lo borra: no puede quedar vacío.
export function ponerRir(reg, v, k = null) {
  const n = repsDe(reg.reps).length, i = k == null ? Math.max(0, n - 1) : Number(k), x = Number(v);
  const rirs = Array.from({ length: Math.max(n, i + 1) }, (_, j) => rirDeSerie(reg, j));
  if (rirs[i] !== x) rirs[i] = x;
  recortarRirs(reg, rirs);
  return reg;
}
// Deja rirs del largo de las series hechas (al borrar o corregir reps) y reg.rir = la última con dato
export function recortarRirs(reg, rirs = reg.rirs) {
  if (!Array.isArray(rirs)) return reg;
  const n = repsDe(reg.reps).length, r = rirs.slice(0, Math.max(n, 1)).map((x) => (x == null || x === '' ? null : Number(x)));
  if (r.some((x) => x != null)) reg.rirs = r; else delete reg.rirs;
  const ult = [...r].reverse().find((x) => x != null);
  if (ult != null) reg.rir = ult; else delete reg.rir;
  return reg;
}

export function numero(v) {
  const n = Number(String(v ?? '').replace(',', '.'));
  return isFinite(n) && String(v ?? '').trim() !== '' ? n : null;
}
const redondear = (n, paso) => Math.round(n / paso) * paso;
export const formatoPeso = (n) => (Math.round(n * 100) / 100).toLocaleString('es-CO');

// Registros de una fila en la semana. El core se anota en el día en que se hace: claves "idFila@idDía".
export function registrosDeFila(registros, fila) {
  return Object.keys(registros || {}).filter((k) => k === fila.id || k.startsWith(fila.id + '@')).sort().map((k) => registros[k]);
}
const conDatos = (r) => r && (repsDe(r.reps).length || String(r.peso || '').trim());

// ---------- Variantes: el mismo ejercicio hecho de otra forma (paralelas o máquina, predicador o barra Z) ----------
// ej.variantes: nombres; la primera es la principal. ej.variante: la que se está usando.
// Cada registro guarda la suya en reg.variante; los que no la tienen (anotados antes) son de la principal.
// El historial, el último registro, la meta y el estancamiento se calculan solo con la misma variante.
export const tieneVariantes = (ej) => !!(ej && Array.isArray(ej.variantes) && ej.variantes.length > 1);
export const varianteDe = (reg, ej) => (tieneVariantes(ej) ? (reg && ej.variantes.includes(reg.variante) ? reg.variante : ej.variantes[0]) : null);
// La que se está usando ahora (para la próxima vez)
export const varianteActual = (ej) => (tieneVariantes(ej) ? (ej.variantes.includes(ej.variante) ? ej.variante : ej.variantes[0]) : null);
// La de una semana: la del primer registro con datos; si no hay nada anotado, la que se está usando
export function varianteEn(ej, regs, sufijo = '') {
  if (!tieneVariantes(ej)) return null;
  for (const f of ej.filas) {
    const r = regs && regs[f.id + sufijo];
    if (r && (r.variante || conDatos(r))) return varianteDe(r, ej);
  }
  return varianteActual(ej);
}
// "Predicador" + "Barra Z" -> "Predicador · Barra Z"; si la variante ya dice el ejercicio, solo la variante
export function nombreConVariante(ej, v) {
  if (!v) return ej.nombre;
  return v.toLowerCase().includes(ej.nombre.toLowerCase()) ? v : ej.nombre + ' · ' + v;
}
// Cada ejercicio (por nombre) y cada una de sus variantes, una vez
export function lineasFuerza(rutina) {
  const vistos = new Set(), out = [];
  for (const d of rutina) for (const ej of d.ejercicios) {
    for (const v of tieneVariantes(ej) ? ej.variantes : [null]) {
      const k = ej.nombre + '|' + (v || '');
      if (vistos.has(k)) continue;
      vistos.add(k);
      out.push({ ej, v, nombre: nombreConVariante(ej, v) });
    }
  }
  return out;
}

// Último registro de una fila antes de la semana indicada (la semana que se cerró pasa a ser "el último").
// filtro { ej, v }: solo los de esa variante del ejercicio (sin filtro, todos)
// rutina: el mismo ejercicio en otro día (pierna A y B) cuenta como la misma sesión: vale lo más reciente de cualquiera,
// incluso de un día anterior de la misma semana
export function ultimoRegistro(semanas, fila, semana, filtro = null, rutina = null) {
  // Un peso sin reps es el que la hoja de hoy dejó en el día: no es una sesión hecha.
  const hecho = (r) => r && repsDe(r.reps).length;
  const sirve = (r) => !filtro || !tieneVariantes(filtro.ej) || filtro.v == null || varianteDe(r, filtro.ej) === filtro.v;
  const gem = rutina ? gemelas(rutina, fila) : null;
  if (gem && gem.otras.length) {
    const previas = Object.keys(semanas || {}).map(Number).filter((n) => n <= semana).sort((a, b) => b - a);
    for (const n of previas) {
      // En la semana vista solo los días anteriores; en las pasadas, del último día al primero
      const filas = gem.todas.filter((g) => n < semana || g.dia < gem.dia).sort((a, b) => b.dia - a.dia);
      for (const g of filas) {
        const reg = registrosDeFila(semanas[n], g.f).filter(hecho).filter(sirve).pop();
        if (reg) return { ...reg, semana: n };
      }
    }
  } else {
    const previas = Object.keys(semanas || {}).map(Number).filter((n) => n < semana).sort((a, b) => b - a);
    for (const n of previas) {
      const reg = registrosDeFila(semanas[n], fila).filter(hecho).filter(sirve).pop();
      if (reg) return { ...reg, semana: n };
    }
  }
  // El de la hoja es de antes de las variantes: cuenta para la principal
  if (filtro && tieneVariantes(filtro.ej) && filtro.v != null && filtro.v !== filtro.ej.variantes[0]) return null;
  return fila.ultimo && (fila.ultimo.reps || fila.ultimo.peso) ? { ...fila.ultimo, semana: null } : null;
}

// La misma fila (misma posición) del ejercicio con el mismo nombre en cada día de la rutina. dia: el orden en la semana
function gemelas(rutina, fila) {
  let propio = null, nombre = null, i = -1;
  rutina.forEach((d, k) => d.ejercicios.forEach((ej) => { const j = ej.filas.indexOf(fila); if (j >= 0 && !propio) { propio = k; nombre = ej.nombre; i = j; } }));
  if (propio == null) return null;
  const todas = [];
  rutina.forEach((d, k) => d.ejercicios.forEach((ej) => { if (ej.nombre === nombre && ej.filas[i] && ej.filas[i].unidad === fila.unidad) todas.push({ f: ej.filas[i], dia: k }); }));
  return { dia: propio, todas, otras: todas.filter((g) => g.f !== fila) };
}

// ---------- 🤸 Peso corporal y ⚖️ salto de peso de cada ejercicio ----------
// Peso corporal (dominadas, paralelas, fondos, flexiones): el peso es el tuyo y no se sube; se avanza con reps.
// ej.corporal manda (true / false); sin marcar, se deduce del nombre
export const CORPORAL = /dominada|paralela|fondo|flexi[oó]n|flexiones|pull.?up|chin.?up|muscle.?up/i;
export const esCorporal = (ej) => !!ej && (ej.corporal === true || (ej.corporal !== false && CORPORAL.test(ej.nombre || '')));
// El salto más chico que deja el equipo: ej.paso (kg) manda; si no, por el nombre (mancuerna 2, máquina o polea 5,
// barra y lo demás 2,5; si dice barra, barra). En discos, medio disco
export function pasoDe(ej, unidad = 'kg') {
  if (unidad === 'discos') return 0.5;
  const p = Number(ej && ej.paso);
  if (p > 0) return p;
  const n = (ej && ej.nombre) || '';
  if (/mancuerna/i.test(n)) return 2;
  if (/barra|ol[ií]mpic/i.test(n)) return 2.5; // «Press plano (barra/máquina)»: con barra manda la barra
  if (/m[aá]quina|polea|cable|jal[oó]n|prensa|smith|cruce|pec.?deck|contractor/i.test(n)) return 5;
  return 2.5;
}
// Deja el peso de una meta en un peso que existe: a saltos enteros desde el último (bajar 25 % en una máquina de 5 en 5
// da 15 kg, no 16,5). Bajar siempre baja al menos un salto; en discos ya va de medio en medio
export function alSalto(meta, ult, paso) {
  const antes = numero(ult && ult.peso);
  if (!meta || !(paso > 0) || antes == null || meta.unidad === 'discos' || !(meta.peso >= 0) || Math.abs(meta.peso - antes) < 0.01) return meta;
  // Al salto más cercano; en un empate, hacia el lado de la meta (bajar 2,5 saltos → 3)
  const d = meta.peso - antes, k = Math.sign(d) * Math.round(Math.abs(d) / paso), saltos = d < 0 ? Math.min(-1, k) : Math.max(1, k);
  const peso = Math.max(0, Math.round((antes + saltos * paso) * 100) / 100);
  if (Math.abs(peso - meta.peso) < 0.01) return meta;
  const t = String(meta.texto || ''), viejo = formatoPeso(meta.peso) + ' ' + meta.unidad;
  return { ...meta, peso, texto: t.includes(viejo) ? t.replace(viejo, formatoPeso(peso) + ' ' + meta.unidad) : t };
}
// Las opciones de sugerencia y metaSesion para un ejercicio y su último registro
export const opcEj = (ej, ult) => ({ paso: pasoDe(ej, (ult && ult.unidad) || 'kg'), corporal: esCorporal(ej) });
export const SALTO_GRANDE = 0.1; // un salto de más del 10 % del peso: antes de subir, 2 reps por encima del tope en todas

// Peso para hoy: si la última vez hizo el tope en todas las series, sube 2,5–5 %; si no, el mismo.
// opc.paso (salto del equipo): sube justo un salto (o los que quepan en el 2,5 %) y nunca a un peso que no existe; si un
// salto pasa del 10 % del peso, pide antes tope + 2 en todas (saltoGrande). opc.corporal: nunca sube
export function sugerencia(fila, ultimo, opc = {}) {
  if (!ultimo) return null;
  const peso = numero(ultimo.peso), unidad = ultimo.unidad || 'kg';
  if (peso == null) return null;
  const igual = { sube: false, peso, unidad, texto: formatoPeso(peso) + ' ' + unidad };
  if (opc.corporal || estadoFila(fila, ultimo).color !== 'sube') return igual;
  if (opc.paso > 0) {
    const paso = unidad === 'discos' ? 0.5 : opc.paso, reps = repsDe(ultimo.reps);
    if (peso > 0 && paso / peso > SALTO_GRANDE && !reps.every((n) => n >= fila.max + 2)) return { ...igual, saltoGrande: paso };
    const n = Math.max(1, Math.floor((peso * 0.025) / paso + 1e-9)), nuevo = Math.round((Math.floor(peso / paso + 1e-9) + n) * paso * 100) / 100;
    return { sube: true, peso: nuevo, unidad, paso, texto: formatoPeso(nuevo) + ' ' + unidad };
  }
  if (unidad === 'discos') return { sube: true, peso: peso + 0.5, unidad, texto: formatoPeso(peso + 0.5) + '–' + formatoPeso(peso + 1) + ' discos' };
  const bajo = Math.max(redondear(peso * 1.025, 0.5), peso + 0.5), alto = Math.max(redondear(peso * 1.05, 0.5), bajo);
  return { sube: true, peso: bajo, unidad, texto: formatoPeso(bajo) + (alto > bajo ? '–' + formatoPeso(alto) : '') + ' kg' };
}

// Series de aproximación antes del primer top set
export function aproximacion(peso, unidad = 'kg') {
  if (!peso) return [];
  const paso = unidad === 'discos' ? 0.5 : 2.5;
  return [[0.5, 8], [0.7, 5], [0.85, 2]].map(([p, reps]) => ({ pct: p * 100, peso: Math.max(paso, redondear(peso * p, paso)), reps, unidad }));
}

// Series hechas (también las de más del plan) por día, total y por músculo en una semana
// objetivos: { músculo: [mín, máx], _: [mín, máx] para los demás } (editables en el resumen del gym)
export function resumenSemana(rutina, registros = {}, objetivos = OBJETIVOS) {
  const dias = [], musculos = {};
  let hechas = 0, plan = 0;
  for (const d of rutina) {
    let dh = 0, dp = 0;
    for (const ej of d.ejercicios) {
      for (const f of ej.filas) {
        const plan = f.series, h = registrosDeFila(registros, f).reduce((s, r) => s + repsDe(r.reps).length, 0);
        dh += h; dp += plan;
        const m = (musculos[ej.musculo] ??= { hechas: 0, plan: 0 });
        m.hechas += h; m.plan += plan;
      }
    }
    dias.push({ id: d.id, nombre: d.nombre, hechas: dh, plan: dp });
    hechas += dh; plan += dp;
  }
  for (const [nombre, m] of Object.entries(musculos)) {
    const [min, max] = objetivos[nombre] || objetivos._ || OBJETIVOS._;
    Object.assign(m, { min, max, estado: m.hechas < min ? 'Bajo' : m.hechas > max ? 'Alto' : 'En rango' });
  }
  return { dias, hechas, plan, musculos };
}

// ---------- Biseries: ej.biserie = true va seguido, sin descanso, con el ejercicio siguiente del día ----------
// Grupos del día en orden: [ej] solo, o [a, b] en biserie
export function gruposDia(ejercicios) {
  const out = [];
  for (let k = 0; k < ejercicios.length; k++) {
    const a = ejercicios[k], b = ejercicios[k + 1];
    if (a.biserie && b) { out.push([a, b]); k++; } else out.push([a]);
  }
  return out;
}
// ¿El ejercicio es parte de una biserie de su día? (el primero lleva la marca; el segundo es el que le sigue)
export function enBiserie(ejercicios, ej) {
  return gruposDia(ejercicios).some((g) => g.length === 2 && g.includes(ej));
}
// "Laterales máquina / posterior" → ["Laterales máquina", "Posterior máquina"]: si la segunda parte es una sola palabra,
// se le agrega lo que sigue a la primera palabra de la primera parte (el aparato o el agarre).
// Una barra entre paréntesis («Press plano (barra/máquina)») o un medio («1/2») no separa dos ejercicios
export function nombresBiserie(nombre) {
  if (/\([^)]*\/[^)]*\)|\d\s*\/\s*\d/.test(String(nombre))) return null;
  const partes = String(nombre).split('/').map((s) => s.trim()).filter(Boolean);
  if (partes.length !== 2) return null;
  const [a, b] = partes, resto = a.split(/\s+/).slice(1).join(' ');
  const segundo = b.charAt(0).toUpperCase() + b.slice(1);
  return [a, !/\s/.test(b) && resto ? segundo + ' ' + resto : segundo];
}

// ---------- Fuerza: 1RM estimado (Epley), historial, récords, última subida y estancamiento ----------
export const PIERNAS = ['Cuádriceps', 'Isquios', 'Glúteo', 'Aductores', 'Pantorrilla'];

export function unoRM(peso, reps) {
  if (!(peso > 0) || !(reps > 0)) return null;
  return reps === 1 ? peso : peso * (1 + reps / 30);
}
// Reps que cuentan para la fuerza: sin las series marcadas como incompletas (y ninguna si el peso quedó mal anotado)
export function repsValidas(reg) {
  const fuera = ((reg && reg.incompletas) || []).map(String);
  if (fuera.includes('p')) return [];
  return repsDe(reg && reg.reps).filter((_, i) => !fuera.includes(String(i)));
}
// Mejor serie de un registro: el peso es el mismo en todas, cuenta la de más reps
export function mejorSerie(reg) {
  const peso = numero(reg && reg.peso), reps = repsValidas(reg);
  if (peso == null || !reps.length) return null;
  const max = Math.max(...reps);
  // total y n: todas las series válidas (doble progresión: mismo peso con más reps en total es avanzar)
  return { peso, reps: max, unidad: reg.unidad || 'kg', rm: unoRM(peso, max), total: reps.reduce((a, b) => a + b, 0), n: reps.length };
}
const mayorRM = (xs) => xs.filter(Boolean).sort((a, b) => b.rm - a.rm)[0];

// Semana a semana, la mejor serie de la fila i del ejercicio. Junta el mismo ejercicio de todos los días (pierna A y B).
// La semana 0 es el "último" que venía de la hoja. Solo la unidad más reciente: kg y discos no se comparan.
// v: la variante (por defecto la que se está usando); un ejercicio sin variantes junta todo, como siempre
export function historial(semanas, rutina, ej, i = 0, hasta = Infinity, v = varianteActual(ej)) {
  const pares = rutina.flatMap((d) => d.ejercicios.filter((x) => x.nombre === ej.nombre).map((x) => ({ f: x.filas[i], x }))).filter((p) => p.f);
  const filas = pares.map((p) => p.f);
  if (!filas.length || filas[0].unidad === 's') return [];
  const sirve = (r, x) => v == null || !tieneVariantes(x) || varianteDe(r, x) === v;
  const principal = (x) => v == null || !tieneVariantes(x) || v === x.variantes[0];
  const puntos = [], base = mayorRM(pares.filter((p) => principal(p.x)).map((p) => p.f.ultimo && mejorSerie(p.f.ultimo)));
  if (base) puntos.push({ semana: 0, ...base });
  for (const n of Object.keys(semanas || {}).map(Number).filter((n) => n <= hasta).sort((a, b) => a - b)) {
    const mejor = mayorRM(pares.flatMap((p) => registrosDeFila(semanas[n], p.f).filter((r) => sirve(r, p.x))).map(mejorSerie));
    if (mejor) puntos.push({ semana: n, ...mejor });
  }
  const u = puntos.length && puntos[puntos.length - 1].unidad, corporal = esCorporal(ej);
  // 🤸 Con peso corporal se comparan las reps, no el 1RM (supera)
  return puntos.filter((p) => p.unidad === u).map((p) => (corporal ? { ...p, corporal: true } : p));
}

// Récords: semanas cuyo 1RM estimado supera todo lo anterior (la primera nunca cuenta: no hay con qué comparar)
export function records(hist) {
  const out = [];
  let mejor = null;
  for (const p of hist) {
    if (mejor != null && p.rm > mejor + 0.05) out.push({ ...p, antes: mejor });
    if (mejor == null || p.rm > mejor) mejor = p.rm;
  }
  return out;
}

// Última vez que el peso subió respecto a la sesión anterior
export function ultimaSubida(hist) {
  for (let k = hist.length - 1; k > 0; k--) {
    if (hist[k].peso > hist[k - 1].peso) return { de: hist[k - 1].peso, a: hist[k].peso, semana: hist[k].semana, unidad: hist[k].unidad };
  }
  return null;
}

// Semanas registradas desde la mejor marca sin superarla (3 o más = estancado). Supera: más 1RM estimado, o más peso sin
// perder 1RM (3,5 × 10 → 4 × 5 dan el mismo 1RM, pero subiste el peso: eso es avanzar)
// Doble progresión: con el mismo peso y al menos las mismas series, más reps en total también es avanzar
// (12 11 10 → 12 12 12). 🤸 Peso corporal: solo cuentan las reps (el peso sigue tu peso del día)
const masReps = (p, m) => p.total != null && m.total != null && (p.n || 0) >= (m.n || 0) && p.total > m.total;
export const supera = (p, m) => !!(p && m && (p.corporal && m.corporal
  ? p.reps > m.reps || masReps(p, m)
  : p.rm > m.rm + 0.05 || (p.peso > m.peso && p.rm >= m.rm - 0.05) || (Math.abs(p.peso - m.peso) < 0.01 && masReps(p, m))));
export function estancamiento(hist) {
  if (hist.length < 2) return null;
  let k = 0;
  hist.forEach((p, j) => { if (supera(p, hist[k])) k = j; });
  const semanas = hist.length - 1 - k;
  return { semanas, mejor: hist[k], estancado: semanas >= 3 };
}

// 📶 Niveles de estancamiento (umbrales en NIVELES): 0 avanzas · 1 alerta (2 entrenos sin superarte) · 2 posible (3-4) ·
// 3 estancado (5 o más) · 4 bajando (los 2 últimos por debajo del 95 % de tu mejor de los últimos 8). No es un diagnóstico
export const NIVELES = { alerta: 2, posible: 3, persistente: 5, regresion: 0.95, ventana: 8 };
export const NOMBRE_NIVEL = ['Avanzando', 'Alerta', 'Posible estancamiento', 'Estancado', 'Bajando'];
export function nivelEstancamiento(hist, niveles = NIVELES) {
  const est = estancamiento(hist || []);
  if (!est) return null;
  const val = (p) => (p.corporal ? (p.total != null ? p.total : p.reps) : p.rm);
  const mejor = Math.max(...hist.slice(-niveles.ventana).map(val)), dos = hist.slice(-2), s = est.semanas;
  let nivel = s >= niveles.persistente ? 3 : s >= niveles.posible ? 2 : s >= niveles.alerta ? 1 : 0;
  if (s >= 2 && dos.every((p) => val(p) < niveles.regresion * mejor)) nivel = 4;
  return { nivel, nombre: NOMBRE_NIVEL[nivel], semanas: s, mejor: est.mejor };
}

// Logro de la semana `sem` apenas se anota (sin esperar a que termine), cuando no es récord de 1RM:
// { tipo: 'peso', de, a }: el peso más alto que has usado · { tipo: 'marca', antes, ahora }: superaste la marca que te tenía quieto
export function logroSemana(hist, sem) {
  const ahora = hist.find((p) => p.semana === sem), antes = hist.filter((p) => p.semana < sem);
  if (!ahora || !antes.length) return null;
  const maxPeso = Math.max(...antes.map((p) => p.peso));
  // Más peso que nunca, sin que las reps se caigan (1RM a no menos del 90 % del mejor)
  if (ahora.peso > maxPeso && ahora.rm >= 0.9 * Math.max(...antes.map((p) => p.rm))) return { tipo: 'peso', de: maxPeso, a: ahora.peso, unidad: ahora.unidad };
  const est = estancamiento(antes);
  if (est && est.semanas >= 1 && supera(ahora, est.mejor)) return { tipo: 'marca', antes: est.mejor, ahora };
  return null;
}

// Qué hacer cuando no sube. Con 2 partidos por semana, mantener la fuerza de pierna ya es ganar.
export function consejoEstancado(semanas, { pierna = false, partidosSemana = 0 } = {}) {
  if (pierna && partidosSemana >= 2) return 'Con ' + String(partidosSemana).replace('.', ',') + ' partidos por semana, mantener la pierna ya es ganar: sube solo los días que llegues fresco y no la hagas el día antes de jugar.';
  if (semanas >= 5) return 'Haz una semana de descarga: baja 10 % el peso y vuelve a subir desde ahí.';
  return 'Cambia el rango de reps (ej. 6-8 en vez de 8-12) o quita una serie para recuperar mejor; revisa sueño y proteína.';
}

// Reserva (RIR: reps que te quedaban en la última serie, 4 = 4 o más) cuando no sube o cuando se puede empujar más
export function consejoRir(rir, estancado = false) {
  if (rir == null || rir === '') return '';
  if (Number(rir) <= 0 && estancado) return 'Llegas al fallo y aun así no sube: es fatiga, no falta de esfuerzo. Haz una semana de descarga.';
  if (Number(rir) >= 3) return 'Te quedaban ' + rir + (Number(rir) >= 4 ? ' o más' : '') + ' reps: empuja hasta dejar solo 1-2 en reserva.';
  return '';
}

// ---------- Registros raros: series que se salen del esquema o pesos que saltan ----------
// reg.incompletas: series (índice, o "p" para el peso) que el usuario dijo que quedaron mal: no cuentan en la fuerza.
// reg.revisadas: las que dijo que están bien: ya no se pregunta. Las series en segundos no se revisan.
const rangoFila = (f) => (f.min === f.max ? String(f.max) : f.min + '-' + f.max);
export function seriesRaras(fila, reg, anterior) {
  if (!reg || fila.unidad === 's') return [];
  const inc = (reg.incompletas || []).map(String), ok = (reg.revisadas || []).map(String), out = [];
  const pocas = Math.max(2, Math.ceil(fila.min / 2));
  repsDe(reg.reps).forEach((r, i) => {
    if (r < pocas) out.push({ i, texto: r + (r === 1 ? ' rep' : ' reps') + ' en la serie ' + (i + 1) + ' y el plan es ' + rangoFila(fila) });
    else if (r > fila.max * 2) out.push({ i, texto: r + ' reps en la serie ' + (i + 1) + ': más del doble del plan (' + rangoFila(fila) + ')' });
  });
  const p = numero(reg.peso), q = anterior && numero(anterior.peso), u = reg.unidad || 'kg';
  if (p != null && q && (anterior.unidad || 'kg') === u && Math.abs(p - q) / q > 0.4) {
    out.push({ i: 'p', texto: 'El peso pasó de ' + formatoPeso(q) + ' a ' + formatoPeso(p) + ' ' + u + ' (cambió más de 40 %)' });
  }
  return out.map((x) => ({ ...x, estado: inc.includes(String(x.i)) ? 'incompleta' : ok.includes(String(x.i)) ? 'ok' : 'pendiente' }));
}
// Los que faltan por responder entre dos semanas, del más nuevo al más viejo
export function registrosRaros(semanas, rutina, desde, hasta) {
  const out = [];
  for (let n = hasta; n >= Math.max(1, desde); n--) {
    const regs = semanas[n] || {};
    for (const d of rutina) for (const ej of d.ejercicios) for (const f of ej.filas) {
      for (const clave of Object.keys(regs).filter((k) => k === f.id || k.startsWith(f.id + '@'))) {
        const raras = seriesRaras(f, regs[clave], ultimoRegistro(semanas, f, n, { ej, v: varianteDe(regs[clave], ej) }, rutina)).filter((x) => x.estado === 'pendiente');
        if (raras.length) out.push({ semana: n, clave, ej, fila: f, reg: regs[clave], raras });
      }
    }
  }
  return out;
}

// El largo de la meta sigue siendo el del plan. Si una serie de más quedó por debajo de la más floja, esa baja a ese número.
// kRir: índice real de esa serie de más (su reserva manda); null si no hubo que bajar nada.
export function baseDelPlan(n, reps) {
  const plan = n || 1, base = reps.slice(0, plan);
  while (base.length && base.length < plan) base.push(base[base.length - 1]);
  const deMas = reps.slice(plan);
  let kRir = null;
  if (base.length && deMas.length && Math.min(...deMas) < Math.min(...base)) {
    const peor = Math.min(...deMas);
    base[base.lastIndexOf(Math.min(...base))] = peor;
    kRir = reps.lastIndexOf(peor);
  }
  return { base, kRir };
}

// Meta de la próxima sesión (doble progresión): con el tope del rango en todas las series sube el peso y vuelve al mínimo
// de reps; si no, el mismo peso con 1 rep más (2 si te quedaban 3 o más en reserva), sin pasar del tope
// opc: { paso, corporal } (ver sugerencia). 🤸 Con peso corporal las reps siguen subiendo sin tope (el peso no cambia);
// con un salto de equipo muy grande, el tope pasa a ser máx + 2 antes de subir
export function metaSesion(fila, ultimo, opc = {}) {
  if (fila.unidad === 's') return null;
  const sug = sugerencia(fila, ultimo, opc);
  if (!sug) return null;
  const u = sug.unidad, texto = (peso, reps) => formatoPeso(peso) + ' ' + u + ' × ' + reps;
  if (sug.sube) return { peso: sug.peso, reps: fila.min, unidad: u, sube: true, texto: texto(sug.peso, fila.min), motivo: 'Llegaste al tope: sube el peso y vuelve a ' + fila.min + ' reps.' };
  const reps = repsValidas(ultimo);
  if (!reps.length) return null;
  const corporal = !!opc.corporal, grande = sug.saltoGrande || null, techo = corporal ? Infinity : grande ? fila.max + 2 : fila.max;
  // La reserva de cada serie (rirs, anotada serie por serie); sin ella, la de la última (rir), como siempre
  const rirs = Array.isArray(ultimo.rirs) ? ultimo.rirs : [];
  const extraDe = (k) => (Number(rirs[k] != null ? rirs[k] : ultimo.rir) >= 3 ? 2 : 1);
  const tope = (n) => Math.min(techo, Math.max(fila.min, n)), extras = { corporal, saltoGrande: grande };
  const pie = (alTope) => (corporal ? (alTope ? ' Peso corporal: si ya sale fácil, baja en 3 segundos.' : ' Peso corporal: el peso no cambia, se avanza con reps.')
    : grande ? ' El salto (' + formatoPeso(grande) + ' ' + u + ') es mucho para este peso: primero ' + techo + ' en todas.' : '');
  if ((fila.series || 1) <= 1) {
    const peor = Math.min(...reps), extra = extraDe(reps.lastIndexOf(peor)), meta = tope(peor + extra);
    const motivo = peor >= techo ? 'Llega a ' + fila.max + ' en todas las series y la próxima subes peso.'
      : 'Supera ' + texto(sug.peso, peor) + (extra === 2 ? ': te sobraban reps, busca 2 más.' : ' con 1 rep más.') + pie(peor >= fila.max);
    return { peso: sug.peso, reps: meta, unidad: u, sube: false, texto: texto(sug.peso, meta), motivo, ...extras };
  }
  // Varias series: se sube la más floja (lo realista: subir la mejor obliga a repetirla en todas). Si faltó alguna, se
  // completa con la última que hiciste. Una serie de más más floja baja esa meta; el plan no crece.
  const { base: antes, kRir } = baseDelPlan(fila.series, reps);
  const metas = antes.map(tope), k = metas.lastIndexOf(Math.min(...metas)), de = metas[k], extra = extraDe(kRir == null ? k : kRir);
  metas[k] = tope(de + extra);
  const motivo = metas[k] === de ? 'Llega a ' + fila.max + ' en todas las series y la próxima subes peso.'
    : 'Sube la serie más floja: ' + de + ' → ' + metas[k] + (extra === 2 ? ' (te sobraban reps)' : '') + '; las demás, como la última vez.'
      + (corporal || grande ? pie(Math.min(...antes) >= fila.max) : Math.max(...metas) >= fila.max ? ' Con ' + fila.max + ' en todas, subes peso.' : '');
  return { peso: sug.peso, reps: Math.max(...metas), series: metas, unidad: u, sube: false, texto: texto(sug.peso, metas.join(' ')), motivo, ...extras };
}

// Últimas 4 semanas por ejercicio (fila principal): el registro más reciente contra el de hace unas 4 semanas
// Cada variante va aparte ("Press plano · Paralelas"): no se comparan entre sí
export function progresoMes(semanas, rutina, hasta, ventana = 4) {
  const out = [];
  for (const { ej, v, nombre } of lineasFuerza(rutina)) {
    const hist = historial(semanas, rutina, ej, 0, hasta, v), corte = hasta - ventana;
    const dentro = hist.filter((p) => p.semana > corte && p.semana > 0), antes = hist.filter((p) => p.semana <= corte || p.semana === 0);
    const fin = dentro[dentro.length - 1], inicio = antes.length ? antes[antes.length - 1] : dentro[0];
    if (!fin || !inicio || inicio === fin) continue;
    out.push({ nombre, variante: v, musculo: ej.musculo, de: inicio, a: fin, cambio: (fin.rm - inicio.rm) / inicio.rm, est: estancamiento(hist) });
  }
  return out.sort((a, b) => b.cambio - a.cambio);
}
