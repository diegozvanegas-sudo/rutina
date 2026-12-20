// 🏋️ Anotar el gym de hoy (botón aparte, encima del ＋): un renglón por ejercicio («press 80 10 10 9»).
// Sin pantalla. Lo guarda la acción gym-rapido (vistas/gym.js) con la misma serie de siempre.
import { formatoPeso, repsDe } from './gym.js';

const llano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const palabras = (t) => llano(t).split(/[^a-z0-9]+/).filter(Boolean);
const num = (t) => Number(String(t).replace(',', '.'));
const nums = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).map(num);

// 3 = el mismo nombre, 2 = empieza por lo escrito, 1 = cada palabra es el principio de una del ejercicio, en orden
function encaja(consulta, nombre) {
  const c = llano(consulta), n = llano(nombre);
  if (!c || !n) return 0;
  if (n === c) return 3;
  if (n.startsWith(c + ' ') || n.startsWith(c + '(')) return 2;
  const busca = palabras(consulta), tiene = palabras(nombre);
  if (!busca.length) return 0;
  let desde = 0;
  for (const w of busca) {
    const j = tiene.findIndex((x, k) => k >= desde && (x === w || x.startsWith(w)));
    if (j < 0) return 0;
    desde = j + 1;
  }
  return 1;
}

// «press 80 10 10 9» → peso 80 y reps 10 10 9. «press 10 10 9» → solo reps (el peso lo pone la app).
// Un peso chico (mancuerna de 14 kg) se escribe con kg o con ×: «curl 14kg 12 12», «curl 14 x 12 12».
// Si el primer número pasa de 30, también es el peso: nadie anota 80 reps.
export function leerLineaGym(linea) {
  const t = String(linea || '').trim().replace(/\s+/g, ' ');
  if (!t) return null;
  const por = t.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?)?\s*[x×]\s*(\d+(?:[.,]\d+)?(?:\s+\d+(?:[.,]\d+)?)*)\s*$/i);
  if (por && por[1].trim()) return { nombre: por[1].trim(), peso: num(por[2]), reps: nums(por[3]), cruda: t };
  const kg = t.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*kg\s+(\d+(?:[.,]\d+)?(?:\s+\d+(?:[.,]\d+)?)*)\s*$/i);
  if (kg && kg[1].trim()) return { nombre: kg[1].trim(), peso: num(kg[2]), reps: nums(kg[3]), cruda: t };
  const cola = t.match(/^(.*?)\s+(\d+(?:[.,]\d+)?(?:\s+\d+(?:[.,]\d+)?)*)\s*$/);
  if (!cola) return { nombre: t, peso: null, reps: [], cruda: t };
  const partes = nums(cola[2]);
  const nombre = cola[1].trim();
  const primero = cola[2].trim().split(/\s+/)[0];
  const pesoClaro = !!nombre && partes.length >= 2 && (/[.,]/.test(primero) || partes[0] > 30);
  if (pesoClaro) return { nombre, peso: partes[0], reps: partes.slice(1), cruda: t };
  return { nombre, peso: null, reps: partes, cruda: t };
}

// Las reps se reparten en orden: cada fila se lleva las series del plan y lo que sobre cae en la última (serie de más).
function repartir(filas, reps) {
  const out = [];
  let i = 0;
  filas.forEach((f, k) => {
    const n = k === filas.length - 1 ? reps.length - i : Math.min(f.series || 1, Math.max(0, reps.length - i));
    const toma = reps.slice(i, i + n);
    i += toma.length;
    if (toma.length) out.push({ id: f.id, reps: toma });
  });
  return out;
}

function textoVista(nombre, corporal, filas) {
  const uno = (f) => f.reps.join(' ');
  if (corporal) return nombre + ' · ' + filas.map(uno).join(' · ') + ' · con tu peso';
  const partes = filas.map((f) => (f.peso == null ? uno(f) : formatoPeso(f.peso) + ' kg × ' + uno(f)));
  const cola = filas.some((f) => f.peso == null) ? ' · sin peso anterior: se guardan solo las reps' : filas.some((f) => f.deLaApp) ? ' · peso de la última vez' : '';
  return nombre + ' · ' + partes.join(' · ') + cola;
}

// ejercicios: los del día, ya planos. { id, nombre, biserie, corporal, filas: [{ id, series, unidad, reps, pesoSugerido }] }
// listos se pueden guardar. quedan se quedan en la caja, con el motivo.
export function interpretarGym(texto, ejercicios) {
  const lista = ejercicios || [], listos = [], quedan = [], usados = new Set();
  for (const cruda of String(texto || '').split(/\n+/)) {
    const linea = leerLineaGym(cruda);
    if (!linea) continue;
    if (!linea.nombre) { quedan.push({ cruda: linea.cruda, motivo: 'falta el nombre del ejercicio' }); continue; }
    if (!linea.reps.length || linea.reps.some((n) => !isFinite(n))) { quedan.push({ cruda: linea.cruda, motivo: 'faltan las reps' }); continue; }
    const puntos = lista.map((ej) => ({ ej, p: encaja(linea.nombre, ej.nombre) })).filter((x) => x.p);
    const top = puntos.reduce((m, x) => Math.max(m, x.p), 0);
    const mejores = puntos.filter((x) => x.p === top).map((x) => x.ej);
    const validos = mejores.filter((ej) => !ej.biserie && (ej.filas || []).some((f) => f.unidad !== 's'));
    if (!mejores.length) { quedan.push({ cruda: linea.cruda, motivo: 'no está en el día de hoy' }); continue; }
    if (!validos.length) {
      quedan.push({ cruda: linea.cruda, motivo: mejores.some((ej) => ej.biserie) ? 'la biserie se anota en el día' : 'lo de segundos se anota en el día' });
      continue;
    }
    if (validos.length > 1) { quedan.push({ cruda: linea.cruda, motivo: 'puede ser ' + validos.map((ej) => ej.nombre).join(' o ') }); continue; }
    const ej = validos[0];
    if (usados.has(ej.id)) { quedan.push({ cruda: linea.cruda, motivo: 'ya va en otro renglón' }); continue; }
    const deReps = ej.filas.filter((f) => f.unidad !== 's');
    if (deReps.some((f) => repsDe(f.reps).length)) { quedan.push({ cruda: linea.cruda, motivo: 'ya tiene series; corrígelo en el día' }); continue; }
    const partes = repartir(deReps, linea.reps);
    if (!partes.length) { quedan.push({ cruda: linea.cruda, motivo: 'faltan las reps' }); continue; }
    const filas = partes.map((p) => {
      const f = deReps.find((x) => x.id === p.id);
      const deLaApp = linea.peso == null && !ej.corporal;
      const peso = ej.corporal ? null : (linea.peso != null ? linea.peso : (f.pesoSugerido ?? null));
      return { id: p.id, reps: p.reps, peso, deLaApp };
    });
    usados.add(ej.id);
    listos.push({ cruda: linea.cruda, ejId: ej.id, nombre: ej.nombre, corporal: !!ej.corporal, filas, texto: textoVista(ej.nombre, ej.corporal, filas) });
  }
  return { listos, quedan };
}
