// 🛡️ Progresar sin lesionarse: las articulaciones que carga cada ejercicio, las molestias de los últimos 14 días (gym y
// fútbol), el semáforo antes de subir (molestias, sueño, proteína, déficit), el cambio cuando un ejercicio lleva 4 semanas
// o más estancado, el aviso de reps muy bajas en codo y hombro, y 1-2 ejercicios del banco (src/banco.js) para cuidar lo
// que se carga ese día. Sin pantalla, para poder probarlo. Las pantallas están en GymDia.tsx y GymExtras.tsx.
// Guardado (se agrega a lo de antes): dias[fecha].molestias = { ejercicio: 1 leve | 2 fuerte } (ya existía)
//   y dias[fecha].molestiaZona = { ejercicio: 'codo' | 'hombro' | … } (dónde dolió; sin ella, la del ejercicio si es una sola)
import { sumarDias } from './fechas.js';
import { repsDe, numero, formatoPeso } from './gym.js';
import { BANCO, ZONAS } from './banco.js';

export const ARTICULACIONES = { hombro: '🦾 Hombro', codo: '💪 Codo', muneca: '✋ Muñeca', espalda: '🧱 Espalda baja', cadera: '🍑 Cadera', rodilla: '🦵 Rodilla', tobillo: '🦶 Tobillo' };
// La zona del banco de ejercicios que cuida cada articulación
export const BANCO_DE = { hombro: 'hombro', codo: 'codo', muneca: 'codo', espalda: 'core', cadera: 'cadera', rodilla: 'rodilla', tobillo: 'tobillo' };
// Molestias del partido (MOLESTIAS de registro.js) → articulación
const DE_FUTBOL = { Rodilla: 'rodilla', 'Cuádriceps': 'rodilla', Tobillo: 'tobillo', Pantorrilla: 'tobillo', Espalda: 'espalda', Aductor: 'cadera' };
export const REPS_SEGURAS = 6;
export const SEMANAS_CAMBIAR = 4;

const sin = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Articulaciones que más carga un ejercicio (por su nombre y su músculo)
export function articulacionesDe(ej) {
  if (!ej) return [];
  const n = sin(ej.nombre), m = sin(ej.musculo), out = new Set(), es = (re) => re.test(n);
  if (m === 'triceps' || es(/tricep|frances|patada|copa/)) out.add('codo');
  else if (es(/peso muerto|rumano|buenos dias|good morning/)) { out.add('espalda'); out.add('cadera'); }
  else if (es(/femoral|isquio/) || m === 'isquios') { out.add('rodilla'); out.add('cadera'); }
  else if (m === 'biceps' || es(/curl|bicep|martillo/)) { out.add('codo'); out.add('muneca'); }
  else {
    if (es(/jalon|dominada|pull ?over|polea alta/)) { out.add('codo'); out.add('hombro'); }
    if (es(/remo|press|militar|lateral|apertura|cruce|pec ?deck|posterior|face ?pull|fondo|paralela|flexion/) || m === 'pecho' || m === 'hombro') out.add('hombro');
    if (es(/fondo|paralela/)) out.add('codo');
    if (es(/sentadilla|prensa|zancada|bulgara|hack|extension de (pierna|cuadricep)|cuadricep|step|sissy/) || m.startsWith('cuadricep')) out.add('rodilla');
    if (es(/peso muerto|rumano|buenos dias|good morning/)) { out.add('espalda'); out.add('cadera'); }
    if (es(/hip thrust|gluteo|abduc|aduct/) || m === 'gluteo') out.add('cadera');
    if (m === 'pantorrilla' || es(/pantorrilla|talon|gemelo/)) out.add('tobillo');
    if (m === 'abdomen' || m === 'core') out.add('espalda');
    if (m === 'espalda' && !out.size) out.add('hombro');
  }
  return [...out];
}

// Ejercicios en los que pocas reps con mucho peso castigan codo u hombro y suman poco para crecer: los de polea, máquina
// o aislamiento que cargan esas articulaciones (no los básicos con barra)
const BASICO_BARRA = /sentadilla|peso muerto|press (de )?banca|press con barra|press militar|dominada|remo con barra|hip thrust/;
export const necesitaRepsAltas = (ej) => !!ej && !ej.calentamiento && !BASICO_BARRA.test(sin(ej.nombre)) && articulacionesDe(ej).some((a) => a === 'codo' || a === 'hombro');
export function avisoReps(ej, fila) {
  if (!fila || fila.unidad === 's' || !necesitaRepsAltas(ej) || !(Number(fila.min) > 0) || fila.min >= REPS_SEGURAS) return '';
  return 'Rango de ' + fila.min + (fila.max && fila.max !== fila.min ? '-' + fila.max : '') + ' reps en un ejercicio que carga ' + juntar(articulacionesDe(ej).filter((a) => a === 'codo' || a === 'hombro').map((a) => (a === 'codo' ? 'el codo' : 'el hombro'))) +
    ': pocas reps con mucho peso lo castigan y suman poco para crecer. Mejor 6-10 u 8-12 (cámbialo en ✏️ Editar la rutina).';
}
const juntar = (l) => (l.length <= 1 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);

// Dónde dolió: la que se anotó o, si no, la del ejercicio cuando es una sola
export function zonaDe(nombre, anotada, rutina = []) {
  if (anotada && ARTICULACIONES[anotada]) return anotada;
  for (const d of rutina) for (const ej of d.ejercicios || []) if (ej.nombre === nombre) { const a = articulacionesDe(ej); return a.length === 1 ? a[0] : null; }
  return null;
}

// Molestias de los últimos días (hoy incluido): [{ fecha, dias, nombre, nivel 1-2, zona, futbol }] de la más nueva a la más vieja
export function molestiasRecientes(est, hoy, ventana = 14) {
  const out = [];
  for (let k = 0; k <= ventana; k++) {
    const f = sumarDias(hoy, -k), d = (est.dias || {})[f];
    if (!d) continue;
    for (const [nombre, nivel] of Object.entries(d.molestias || {})) if (Number(nivel) > 0) out.push({ fecha: f, dias: k, nombre, nivel: Number(nivel), zona: zonaDe(nombre, (d.molestiaZona || {})[nombre], est.rutina), futbol: false });
    for (const m of (d.partido && d.partido.molestias) || []) out.push({ fecha: f, dias: k, nombre: '⚽ ' + m, nivel: 1, zona: DE_FUTBOL[m] || null, futbol: true, banco: m });
  }
  return out;
}

// Por articulación: cuántas veces, la peor, hace cuánto la última y si va a más (última semana contra la anterior)
export function resumenArticulaciones(molestias) {
  const por = {};
  for (const m of molestias) {
    if (!m.zona) continue;
    const x = (por[m.zona] ??= { zona: m.zona, nombre: ARTICULACIONES[m.zona], veces: 0, peor: 0, ultima: m.dias, ejercicios: [], ahora: 0, antes: 0 });
    x.veces++; x.peor = Math.max(x.peor, m.nivel); x.ultima = Math.min(x.ultima, m.dias);
    if (!x.ejercicios.includes(m.nombre)) x.ejercicios.push(m.nombre);
    if (m.dias <= 6) x.ahora += m.nivel; else x.antes += m.nivel;
  }
  return Object.values(por).map((x) => ({ ...x, tendencia: x.ahora > x.antes && x.antes > 0 ? 'sube' : x.antes > 0 && x.ahora === 0 ? 'baja' : x.antes > 0 && x.ahora < x.antes ? 'baja' : x.ahora > 0 && x.antes === 0 ? 'nueva' : 'igual' }))
    .sort((a, b) => b.peor - a.peor || a.ultima - b.ultima || b.veces - a.veces);
}
export function textoArticulacion(x) {
  const hace = x.ultima === 0 ? 'hoy' : x.ultima === 1 ? 'ayer' : 'hace ' + x.ultima + ' días';
  return x.nombre + ': ' + x.veces + (x.veces === 1 ? ' vez' : ' veces') + ' en 14 días, ' + (x.peor >= 2 ? 'fuerte' : 'leve') + ', la última ' + hace +
    (x.tendencia === 'sube' ? ', va a más' : x.tendencia === 'baja' ? ', va a menos' : '') + ' (' + x.ejercicios.join(', ') + ')';
}

const ORDEN = { normal: 0, reps: 1, mantener: 2, bajar: 3 };
const NIVEL_DE = { normal: 'verde', reps: 'amarillo', mantener: 'amarillo', bajar: 'rojo' };
const hace = (k) => (k === 0 ? 'hoy' : k === 1 ? 'ayer' : 'hace ' + k + ' días');
// 🚦 ¿Se puede subir en este ejercicio? ctx = { molestias, sueno: horas promedio 7 días | null,
//   proteina: { conDato, cumplidos } | null, deficit: bool }
// accion: normal (lo de siempre) · reps (sube reps, no peso) · mantener (repite lo último) · bajar (−10 % y sin dolor)
export function semaforo(ej, ctx = {}) {
  let accion = 'normal';
  const razones = [], poner = (a, r) => { razones.push(r); if (ORDEN[a] > ORDEN[accion]) accion = a; };
  const mol = ctx.molestias || [], zonas = articulacionesDe(ej);
  const propias = mol.filter((m) => !m.futbol && m.nombre === ej.nombre);
  const deZona = mol.filter((m) => m.nombre !== ej.nombre && m.zona && zonas.includes(m.zona));
  const fuerte = propias.find((m) => m.nivel >= 2 && m.dias <= 7), fuerteZona = deZona.find((m) => m.nivel >= 2 && m.dias <= 7);
  if (fuerte) poner('bajar', 'Molestia fuerte aquí ' + hace(fuerte.dias));
  else if (fuerteZona) poner('bajar', 'Molestia fuerte en ' + ARTICULACIONES[fuerteZona.zona].split(' ').slice(1).join(' ').toLowerCase() + ' (' + fuerteZona.nombre + ') ' + hace(fuerteZona.dias));
  const leve = propias.find((m) => m.dias <= 14);
  if (!fuerte && leve) poner('mantener', 'Molestia aquí ' + hace(leve.dias));
  const zonaLeves = deZona.filter((m) => m.dias <= 14);
  if (!fuerteZona && zonaLeves.length) {
    const z = ARTICULACIONES[zonaLeves[0].zona].split(' ').slice(1).join(' ').toLowerCase();
    if (zonaLeves.length >= 2) poner('mantener', 'Molestias en ' + z + ' ' + zonaLeves.length + ' veces en 14 días');
    else if (zonaLeves[0].dias <= 7) poner('reps', 'Molestia en ' + z + ' (' + zonaLeves[0].nombre + ') ' + hace(zonaLeves[0].dias));
  }
  if (ctx.sueno != null && ctx.sueno < 6) poner('reps', 'Duermes ' + String(ctx.sueno).replace('.', ',') + ' h de promedio');
  const p = ctx.proteina;
  if (p && p.conDato >= 4 && p.cumplidos < p.conDato / 2) poner('reps', 'Proteína: llegaste a la meta ' + p.cumplidos + ' de ' + p.conDato + ' días');
  const nota = ctx.deficit ? 'Estás bajando de peso: mantener la fuerza ya es ganar. Sube solo cuando llegues al tope de reps.' : '';
  return { accion, nivel: NIVEL_DE[accion], razones, nota };
}
export const ICONO_SEMAFORO = { verde: '🟢', amarillo: '🟡', rojo: '🔴' };

const redondear = (n, paso) => Math.round(n / paso) * paso;
const repsUltimas = (fila, ult) => {
  const n = (fila && fila.series) || 1, reps = repsDe(ult && ult.reps).filter((x) => x > 0).slice(0, n);
  while (reps.length && reps.length < n) reps.push(reps[reps.length - 1]);
  return reps;
};
// La meta con el semáforo encima: no cambia la de siempre si todo está en verde
export function cuidarMeta(meta, fila, ult, s) {
  if (!meta || !s || meta.descarga || meta.liviano) return meta;
  const conCuidado = (m) => ({ ...m, cuidado: s });
  const peso = numero(ult && ult.peso), u = (ult && ult.unidad) || meta.unidad || 'kg';
  if (s.accion === 'normal') return s.nota && meta.sube ? conCuidado({ ...meta, motivo: meta.motivo + ' ' + s.nota }) : s.nota ? conCuidado(meta) : meta;
  if (peso == null) return conCuidado(meta);
  const reps = repsUltimas(fila, ult), textoReps = reps.length ? reps.join(' ') : String(fila.min || '');
  const igual = (p, motivo) => conCuidado({ ...meta, peso: p, unidad: u, sube: false, series: reps, reps: reps.length ? Math.max(...reps) : fila.min, texto: formatoPeso(p) + ' ' + u + ' × ' + textoReps, motivo });
  if (s.accion === 'bajar') {
    const p = u === 'discos' ? Math.max(0.5, peso - 0.5) : Math.max(0, redondear(peso * 0.9, 0.5));
    return igual(p, 'Baja 10 % y deja 3 reps en reserva. Con dolor no se progresa. Sin dolor 2 semanas, vuelves a subir.');
  }
  if (s.accion === 'mantener') return igual(peso, 'Repite lo de la última vez, sin dolor. Si duele, cambia de variante o de ejercicio.');
  // reps: si tocaba subir peso, se espera; si tocaba sumar reps, sigue igual
  if (meta.sube) return igual(peso, 'Todavía no subas el peso: repite y sube cuando eso mejore.');
  return conCuidado({ ...meta, motivo: meta.motivo + ' Solo reps, no peso.' });
}

// 🔄 4 semanas o más sin récord: insistir con lo mismo no sirve, hay que cambiar algo
export function cambioEstancado(ej, semanas) {
  if (!ej || ej.calentamiento || !(semanas >= SEMANAS_CAMBIAR)) return '';
  const pre = semanas + ' entrenos sin superar tu marca: no insistas con lo mismo. ';
  if (necesitaRepsAltas(ej)) return pre + 'Haz 3 semanas con 10 % menos de peso en 10-12 reps (o cambia la variante) y vuelve a tu rango con más base. Cuida el codo y el hombro.';
  return pre + 'Haz una semana de descarga y después 3 semanas en otro rango de reps (ej. 8-10 si venías en 6-8), o cambia la variante.';
}

// 🛡️ Cuidar las articulaciones hoy: 1-2 ejercicios del banco para lo que carga el día, primero lo que molesta.
// Cambian con los días (para no hacer siempre lo mismo). Con molestia, solo los de nivel 1
export function cuidadoDelDia(d, molestias = [], fecha = '2026-01-01', max = 2) {
  const carga = {};
  for (const ej of (d && d.ejercicios) || []) { if (ej.calentamiento) continue; for (const a of articulacionesDe(ej)) carga[BANCO_DE[a]] = (carga[BANCO_DE[a]] || 0) + 1; }
  const molesta = {};
  for (const m of molestias) {
    const z = m.zona ? BANCO_DE[m.zona] : m.banco === 'Isquios' ? 'isquios' : null;
    if (z && m.dias <= 14) molesta[z] = Math.max(molesta[z] || 0, m.nivel);
  }
  const zonas = [...new Set([...Object.keys(molesta).sort((a, b) => molesta[b] - molesta[a]), ...Object.keys(carga).sort((a, b) => carga[b] - carga[a])])].slice(0, max);
  const n = Math.floor(Date.parse(fecha) / 86400000) || 0;
  return zonas.map((z) => {
    const lista = BANCO.filter((x) => x.z === z && (molesta[z] ? x.nv === 1 : x.nv <= 2));
    if (!lista.length) return null;
    const ej = lista[n % lista.length];
    return { zona: z, titulo: ZONAS[z], ej, porque: molesta[z] ? 'te molestó hace poco' : 'hoy la cargas en ' + carga[z] + (carga[z] === 1 ? ' ejercicio' : ' ejercicios') };
  }).filter(Boolean);
}
export const dosisBanco = (x) => (x.d.series || 1) + ' × ' + (x.d.seg ? x.d.seg + ' s' : x.d.reps) + (x.d.lados ? ' por lado' : '');

// Todo lo que el semáforo necesita de un día, ya juntado. sueno y proteina vienen de fuera para no atar esto a la pantalla
export function contextoCuidado(est, fecha, { sueno = null, proteina = null, ritmo = null, quiereBajar = false } = {}) {
  return { molestias: molestiasRecientes(est, fecha), sueno, proteina, deficit: ritmo != null ? ritmo <= -0.15 : !!quiereBajar };
}
