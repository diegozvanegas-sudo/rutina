// 🧾 Un solo contexto del deportista para el análisis (las reglas de la app y el texto para Claude). Cada dato dice de dónde
// sale: registrado (lo anotaste), calculado (sale de lo anotado), estimado (un valor por defecto o aproximado) o falta, y
// hace cuántos días es. Así Claude no inventa y la app sabe qué pedirte. Sin pantalla, para poder probarlo.
// Perfil: e().config.deportista = { nacimiento, sexo 'H'|'M', experiencia (años), objetivo, lesiones (texto), lugar }
import { sumarDias, diasEntre, semanaDe } from './fechas.js';
import { pesos, tendencia } from './dieta.js';
import { promedioSueno, partidos } from './registro.js';
import { molestiasRecientes } from './articulaciones.js';

export const OBJETIVOS = { musculo: '💪 Ganar músculo', fuerza: '🏋️ Ganar fuerza', grasa: '🔥 Bajar grasa', futbol: '⚽ Rendir en el fútbol', salud: '🌿 Salud y constancia' };
export const LUGARES = { gym: '🏢 Gimnasio', casa: '🏠 En casa', mixto: '🔀 Los dos' };
export const NIVELES = { estres: ['', 'bajo', 'normal', 'alto'], dolor: ['', 'nada', 'algo', 'mucho'], motivacion: ['', 'pocas', 'normales', 'muchas'] };

const dato = (v, de, dias = null) => ({ v, de, ...(dias != null ? { dias } : {}) });
const falta = () => ({ v: null, de: 'falta' });
const r1 = (n) => Math.round(n * 10) / 10;

export function edadDe(nacimiento, hoy) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nacimiento || '')) return null;
  const [a, m, d] = nacimiento.split('-').map(Number), [ha, hm, hd] = hoy.split('-').map(Number);
  return ha - a - (hm < m || (hm === m && hd < d) ? 1 : 0);
}

// tipo: 'sesion' (lo de hoy y la semana) o 'semana' (más historial). fase: la de analisis.js faseDe
/** @param {any} est @param {string} hoy @param {{ tipo?: string, fase?: any }} [o] */
export function contextoUsuario(est, hoy, { tipo = 'sesion', fase = null } = {}) {
  const dep = (est.config || {}).deportista || {}, cfgDieta = (est.dieta || {}).config || {}, dias = est.dias || {};
  const ultimos = (n) => Array.from({ length: n }, (_, i) => sumarDias(hoy, -i));
  // Perfil
  const edad = edadDe(dep.nacimiento, hoy);
  const perfil = {
    edad: edad != null ? dato(edad, 'registrado') : est.plan12 && est.plan12.edad ? dato(est.plan12.edad, 'estimado') : falta(),
    sexo: dep.sexo ? dato(dep.sexo, 'registrado') : falta(),
    estatura: Number(cfgDieta.estatura) > 0 ? dato(Number(cfgDieta.estatura), 'registrado') : falta(),
    experiencia: dep.experiencia != null && dep.experiencia !== '' ? dato(Number(dep.experiencia), 'registrado') : falta(),
    objetivo: dep.objetivo ? dato(dep.objetivo, 'registrado') : falta(),
    lesiones: dep.lesiones != null ? dato(dep.lesiones || 'ninguna', 'registrado') : falta(),
    lugar: dep.lugar ? dato(dep.lugar, 'registrado') : falta(),
  };
  // Estado del cuerpo
  const lista = pesos(dias).filter((x) => x.fecha <= hoy), ult = lista[lista.length - 1];
  const estado = {
    peso: ult ? dato(r1(tendencia(lista)), lista.length >= 3 ? 'calculado' : 'registrado', diasEntre(ult.fecha, hoy)) : falta(),
    meta: Number(cfgDieta.meta) > 0 ? dato(Number(cfgDieta.meta), 'registrado') : falta(),
    ritmoKgSemana: fase && fase.ritmo != null ? dato(r1(fase.ritmo * 100) / 100, 'calculado') : falta(),
    fase: fase && fase.fase ? dato(fase.fase, Number(cfgDieta.meta) > 0 && ult ? 'calculado' : 'estimado') : falta(),
  };
  // Nutrición
  const nutricion = { proteinaGkg: fase && fase.gkg != null ? dato(Math.round(fase.gkg * 100) / 100, 'calculado') : falta() };
  // Actividad
  const ventana = tipo === 'semana' ? 28 : 14;
  const juegos = partidos(est).filter((p) => p.fecha <= hoy && diasEntre(p.fecha, hoy) < ventana);
  const pasos = ultimos(7).map((f) => Number(((dias[f] || {}).metas || {}).pasos) || 0).filter((x) => x > 0);
  const sem = semanaDe(hoy), regs = (est.semanas || {})[sem] || {};
  const actividad = {
    futbol: juegos.length ? dato({ partidos: juegos.length, minutos: juegos.reduce((s, p) => s + (Number(p.minutos) || 0), 0), dias: ventana }, 'registrado', diasEntre(juegos[juegos.length - 1].fecha, hoy)) : ((est.config || {}).futbol || []).length ? dato({ partidos: 0, dias: ventana }, 'registrado') : falta(),
    pasos: pasos.length >= 3 ? dato(Math.round(pasos.reduce((a, b) => a + b, 0) / pasos.length), 'calculado') : falta(),
    gymSemana: dato({ ejerciciosAnotados: Object.keys(regs).length }, 'registrado'),
  };
  // Recuperación
  const suenos = promedioSueno(dias, ultimos(7)), listo = (dias[hoy] || {}).listo || {};
  const molestias = molestiasRecientes(est, hoy, ventana);
  const recuperacion = {
    sueno: suenos ? dato({ horas: suenos.horas, noches: suenos.noches }, suenos.noches >= 4 ? 'calculado' : 'estimado') : falta(),
    molestias: dato(molestias.map((m) => ({ que: m.nombre, zona: m.zona, nivel: m.nivel, hace: m.dias })), 'registrado'),
    hoy: Object.keys(listo).length ? dato(Object.fromEntries(['sueno', 'energia', 'estres', 'dolor', 'motivacion', 'trago', 'min'].filter((k) => listo[k] != null).map((k) => [k, listo[k]])), 'registrado', 0) : falta(),
  };
  const plan = { semana: dato(sem, 'calculado'), tope: fase && fase.tope != null ? dato(fase.tope, 'calculado') : falta(), ...(fase && fase.mini ? { minicut: dato({ dia: fase.mini, hasta: fase.miniFin, series: 'un tercio menos', subirPeso: false }, 'registrado') } : {}) };
  const ctx = { hoy, tipo, perfil, estado, nutricion, actividad, recuperacion, plan };
  return { ...ctx, calidad: calidadDe(ctx) };
}

// Lo que falta o está viejo, en el orden en que más ayuda, con el texto para pedirlo
const PEDIR = [
  ['estado.peso', '⚖️ Pésate (Dieta → Peso), mejor 4 mañanas por semana', '#dieta/peso'],
  ['nutricion.proteinaGkg', '🍗 Marca tus comidas 4 días de la semana (Dieta → Hoy) para medir la proteína', '#dieta'],
  ['recuperacion.sueno', '😴 Anota a qué hora te acostaste y te levantaste (Hoy)', '#hoy'],
  ['estado.meta', '🎯 Ponle meta a tu peso (Dieta → Peso)', '#dieta/peso'],
  ['perfil.objetivo', '🏅 Elige tu objetivo principal (Progreso → Tu perfil)', '#progreso'],
  ['perfil.experiencia', '🏅 Di cuántos años llevas entrenando (Progreso → Tu perfil)', '#progreso'],
  ['perfil.lesiones', '🏅 Anota tus lesiones o «ninguna» (Progreso → Tu perfil)', '#progreso'],
  ['perfil.edad', '🏅 Pon tu fecha de nacimiento (Progreso → Tu perfil)', '#progreso'],
  ['perfil.sexo', '🏅 Elige tu sexo (para el gasto calórico)', '#progreso'],
  ['perfil.estatura', '📏 Pon tu estatura (Dieta → Peso)', '#dieta/peso'],
  ['recuperacion.hoy', '🚦 Responde «¿Cómo llegas hoy?» al abrir el día del gym', '#gym'],
  ['actividad.pasos', '👟 Anota tus pasos en Metas', '#metas'],
];
export function calidadDe(ctx) {
  const faltan = [], viejos = [];
  for (const [ruta, texto, ir] of PEDIR) {
    const [a, b] = ruta.split('.'), x = ctx[a][b];
    if (!x || x.de === 'falta') faltan.push({ ruta, texto, ir });
    else if (x.de === 'estimado') viejos.push({ ruta, texto, ir, estimado: true });
  }
  const peso = ctx.estado.peso;
  if (peso.de !== 'falta' && peso.dias > 7) viejos.unshift({ ruta: 'estado.peso', texto: '⚖️ Tu último peso es de hace ' + peso.dias + ' días: pésate', ir: '#dieta/peso' });
  const total = PEDIR.length, puntaje = Math.round(((total - faltan.length - viejos.length * 0.5) / total) * 100);
  return { puntaje: Math.max(0, puntaje), faltan, viejos };
}

// Para el texto de Claude: el JSON (sin lo que falta, que va aparte) y la lista de lo que falta
export function textoContexto(ctx) {
  const limpio = {};
  for (const k of ['perfil', 'estado', 'nutricion', 'actividad', 'recuperacion', 'plan']) {
    limpio[k] = Object.fromEntries(Object.entries(ctx[k]).filter(([, x]) => x.de !== 'falta').map(([n, x]) => [n, x.dias != null ? { valor: x.v, fuente: x.de, haceDias: x.dias } : { valor: x.v, fuente: x.de }]));
  }
  const q = ctx.calidad;
  return [
    '## Contexto del deportista (JSON; fuente: registrado = lo anotó, calculado = sale de lo anotado, estimado = aproximado)',
    '```json', JSON.stringify(limpio), '```',
    '',
    '## Calidad de los datos: ' + q.puntaje + ' / 100',
    ...(q.faltan.length ? ['Faltan (no los supongas; si cambian la conclusión, dilo):', ...q.faltan.map((x) => '- ' + x.ruta)] : ['- No falta nada importante']),
    ...(q.viejos.length ? ['Viejos o aproximados:', ...q.viejos.map((x) => '- ' + x.ruta + (x.estimado ? ' (estimado)' : ''))] : []),
  ];
}
