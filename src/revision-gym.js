// 🧭 Revisión de la semana del gym: cuánto llevas por músculo, cuánto falta para el rango, si con lo que queda llegas y qué
// hacer (máximo 3 cosas). También revisa cada sesión (15-25 series efectivas está bien, más de 30 ya baja la calidad) y las
// series que se caen mucho (si la última serie hace 30 % menos reps que la primera, sobra volumen o falta descanso).
// Sin calentamiento. Sin pantalla, para poder probarlo; la pantalla está en src/react/pantallas/GymRevision.tsx
import { OBJETIVOS } from './datos_iniciales.js';
import { registrosDeFila, repsDe } from './gym.js';
import { lunesDe, sumarDias } from './fechas.js';
import { horasSueno } from './registro.js';
import { suenoDeHoras } from './entreno-hoy.js';

export const DIAS_CORTOS = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const hechasDe = (registros, f) => registrosDeFila(registros, f).reduce((s, r) => s + repsDe(r.reps).length, 0);
const nombreDia = (d) => (DIAS_CORTOS[d.diaSemana] ? DIAS_CORTOS[d.diaSemana] + ' · ' : '') + d.nombre;

// Series efectivas de una sesión: menos de 15 corta, 15-25 bien, 26-30 alta, más de 30 mucha (decidido con Diego 2026-12-06)
export function nivelSesion(series) {
  if (series > 30) return { estado: 'mucha', texto: 'Mucha: después de ~30 series las últimas ya no rinden' };
  if (series > 25) return { estado: 'alta', texto: 'Alta: vale si las últimas series no se caen' };
  if (series >= 15) return { estado: 'bien', texto: 'En rango (15-25)' };
  return { estado: 'corta', texto: series ? 'Corta: bien si es un día de apoyo' : 'Sin series' };
}

// Series efectivas que planea un día (sin calentamiento) y por músculo, con los músculos que pasan de MAX_POR_SESION.
// Para el ⓘ del editor de la rutina
export function seriesDelDia(d) {
  const porMusculo = {};
  let total = 0;
  for (const ej of (d && d.ejercicios) || []) {
    if (ej.calentamiento) continue;
    const n = (ej.filas || []).reduce((s, f) => s + (Number(f.series) || 0), 0), m = ej.musculo || 'Sin músculo';
    porMusculo[m] = (porMusculo[m] || 0) + n;
    total += n;
  }
  const altos = Object.entries(porMusculo).filter(([, n]) => n > MAX_POR_SESION).map(([musculo, series]) => ({ musculo, series }));
  return { total, porMusculo, altos, ...nivelSesion(total) };
}

// rutina: los días de la semana (ya con descansos y descarga, src/descarga.js rutinaDe); registros: los de esa semana;
// porVenir: ids de los días que todavía se pueden hacer esta semana (hoy incluido). Devuelve músculos, sesiones, caídas y consejos
// mini: semana de ⚡ minicut: lo que no se hizo no se recupera en otro día
export function revisionSemana({ rutina = [], registros = {}, objetivos = OBJETIVOS, porVenir = [], mini = false } = {}) {
  const vienen = new Set(porVenir), m = {}, sesiones = [], caidas = [];
  for (const d of rutina) {
    let plan = 0, hechas = 0;
    for (const ej of d.ejercicios || []) {
      if (ej.calentamiento) continue;
      const x = (m[ej.musculo] ??= { musculo: ej.musculo, hechas: 0, plan: 0, quedan: 0, dias: [], porDia: {} });
      for (const f of ej.filas || []) {
        const p = Number(f.series) || 0, h = hechasDe(registros, f);
        x.plan += p; x.hechas += h; plan += p; hechas += h;
        if (p && d.id !== 'core') x.porDia[nombreDia(d)] = (x.porDia[nombreDia(d)] || 0) + p;
        if (vienen.has(d.id) && p > h) { x.quedan += p - h; if (!x.dias.includes(d)) x.dias.push(d); }
        const ult = registrosDeFila(registros, f).at(-1), reps = repsDe(ult && ult.reps);
        if (reps.length >= 2 && reps[0] >= 5 && reps.at(-1) <= reps[0] * 0.7) caidas.push({ nombre: ej.nombre, musculo: ej.musculo, de: reps[0], a: reps.at(-1), dia: d.nombre });
      }
    }
    if (plan) sesiones.push({ id: d.id, nombre: nombreDia(d), plan, hechas, viene: vienen.has(d.id), ...nivelSesion(plan) });
  }
  const musculos = Object.values(m).filter((x) => x.plan).map((x) => {
    const [min, max] = objetivos[x.musculo] || objetivos._ || OBJETIVOS._, llega = x.hechas + x.quedan;
    const falta = Math.max(0, min - x.hechas), sobra = Math.max(0, llega - max), proximo = x.dias[0] ? nombreDia(x.dias[0]) : null;
    let estado, consejo;
    if (x.hechas > max) { estado = 'pasado'; consejo = x.quedan ? 'Ya pasaste el máximo: en lo que queda quita ' + Math.min(x.quedan, sobra) + ' serie' + (Math.min(x.quedan, sobra) > 1 ? 's' : '') + '.' : 'Te pasaste por ' + (x.hechas - max) + '. La próxima semana, menos series aquí.'; }
    else if (x.hechas >= min) { estado = 'listo'; consejo = sobra ? 'Ya está en rango. Si haces todo lo que queda llegas a ' + llega + ' (máx. ' + max + '): puedes quitar ' + sobra + '.' : 'Ya está en rango' + (x.quedan ? ': termina lo que queda sin agregar.' : '.'); }
    else if (llega >= min) { estado = 'va'; consejo = 'Te faltan ' + falta + ' para el mínimo y quedan ' + x.quedan + (proximo ? ' (' + proximo + ')' : '') + ': si las haces, llegas.'; }
    else if (x.quedan) { estado = 'corto'; consejo = mini ? 'Haciendo lo que queda llegas a ' + llega + ' de ' + min + '. En el minicut no agregues más: con eso mantienes.' : 'Aunque hagas todo llegas a ' + llega + ' de ' + min + ': suma ' + (min - llega) + ' serie' + (min - llega > 1 ? 's' : '') + ' en ' + proximo + '.'; }
    else { estado = 'corto'; consejo = 'Esta semana se quedó en ' + x.hechas + ' de ' + min + (x.plan < min ? '. Tu rutina solo planea ' + x.plan + ': agrégale series en ✏️ Editar.' : '. No queda día para recuperarlo: la próxima, no te saltes ese día.'); }
    return { ...x, dias: x.dias.map((d) => d.id), min, max, llega, falta, sobra, estado, consejo, reparto: reparto(x.porDia) };
  });
  const ORDEN = { corto: 0, pasado: 1, va: 2, listo: 3 };
  musculos.sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || a.musculo.localeCompare(b.musculo));
  const hechas = musculos.reduce((s, x) => s + x.hechas, 0), plan = musculos.reduce((s, x) => s + x.plan, 0), quedan = musculos.reduce((s, x) => s + x.quedan, 0);
  return { musculos, sesiones, caidas, hechas, plan, quedan, consejos: consejosSemana(musculos, sesiones, caidas, quedan, mini) };
}

// ---------- Reparto: series de un músculo en cada sesión ----------
// Más de ~10 series efectivas de un músculo en una sesión ya rinden poco: si se entrena 2 o más días, ~5-10 en cada uno.
// porDia: { 'Lun · Torso A': 8, … } (series del plan). Devuelve el aviso o null
export const MAX_POR_SESION = 10;
export function reparto(porDia = {}) {
  const l = Object.entries(porDia).filter(([, n]) => n > 0);
  const alto = l.filter(([, n]) => n > MAX_POR_SESION);
  // Un solo día a la semana no se marca: solo se reparte lo que ya se entrena 2 o más días
  if (!alto.length || l.length < 2) return null;
  const txt = l.map(([d, n]) => n + ' el ' + d).join(' y ');
  return (alto.length === l.length ? 'Mucho por sesión: ' : 'Disparejo: ') + txt + '. Repártelo en ~5-10 por sesión: lo que pasa de ' + MAX_POR_SESION + ' en un día rinde menos.';
}

// ---------- Nivel por músculo: mantener, crecer o avanzado ----------
// Crecer es el rango de siempre del músculo (OBJETIVOS); mantener y avanzado salen de él (10-20 → 6-8 y 15-25)
export const NIVELES = [['mantener', '🛡️ Mantener'], ['crecer', '🌱 Crecer'], ['avanzado', '🚀 Avanzado']];
export const baseDe = (musculo) => [...(OBJETIVOS[musculo] || OBJETIVOS._)];
export function rangoNivel(base, nivel) {
  const [min, max] = base;
  if (nivel === 'mantener') return [Math.max(2, Math.round(min * 0.6)), Math.max(3, Math.round(min * 0.8))];
  if (nivel === 'avanzado') return [Math.round(min * 1.5), Math.round(max * 1.25)];
  return [min, max];
}
// El nivel de un rango (null si lo puso a mano con otros números)
export function nivelDe(rango, base) {
  const [a, b] = rango || base;
  const n = NIVELES.find(([k]) => { const [x, y] = rangoNivel(base, k); return x === Number(a) && y === Number(b); });
  return n ? n[0] : null;
}

// ---------- ¿Subir series la próxima semana? ----------
// Solo si progresas y recuperas bien. recuperacion: { sueno: [1-3…], energia: [1-3…] } de los días de la semana (🚦 Antes de
// entrenar y las horas de Hoy); progreso: [{ musculo, cambio }] de progresoMes (src/gym.js). No hay dato de hambre: no se usa
export function subirOQuedarse(musculos = [], { sueno = [], energia = [] } = {}, progreso = []) {
  const prom = (l) => (l.length ? l.reduce((s, x) => s + x, 0) / l.length : null), dias = Math.max(sueno.length, energia.length);
  const s = prom(sueno), en = prom(energia), uno = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
  const datos = [s != null && 'sueño ' + uno(s) + '/3', en != null && 'energía ' + uno(en) + '/3'].filter(Boolean).join(', ');
  if (dias < 2) return { estado: 'sin-datos', texto: '📝 Para decirte si subir, anota cómo llegas (sueño y energía) en 🚦 Antes de entrenar al menos 2 días de la semana.' };
  if ((s != null && s < 2) || (en != null && en < 2)) return { estado: 'quedarse', texto: '😴 Esta semana llegaste cansado (' + datos + '): no subas series. Quédate en el mínimo del rango hasta que duermas y llegues mejor.' };
  const cambio = {};
  for (const p of progreso) (cambio[p.musculo] ??= []).push(p.cambio);
  const progresa = (m) => (cambio[m] || []).length && prom(cambio[m]) > 0.01;
  const suben = musculos.filter((x) => x.hechas >= x.min && x.hechas + 2 <= x.max && progresa(x.musculo)).map((x) => x.musculo).slice(0, 3);
  if (suben.length) return { estado: 'subir', musculos: suben, texto: '⬆ Recuperas bien (' + datos + ') y progresas en ' + suben.join(', ') + ': la próxima semana puedes sumar 1-2 series ahí, sin pasar del máximo.' };
  const quietos = musculos.filter((x) => x.hechas >= x.min && (cambio[x.musculo] || []).length && !progresa(x.musculo)).map((x) => x.musculo).slice(0, 3);
  if (quietos.length) return { estado: 'quedarse', texto: '➡️ Recuperas bien, pero no estás subiendo peso ni reps en ' + quietos.join(', ') + '. Antes de sumar series, busca subir con las que tienes (técnica, descanso, comida).' };
  return { estado: 'quedarse', texto: '✅ Recuperas bien (' + datos + '). Mantén el volumen: primero llega al rango en todo; sumar series viene después.' };
}

// Lo más importante primero, máximo 3
function consejosSemana(musculos, sesiones, caidas, quedan, mini) {
  const out = [];
  const cortos = musculos.filter((x) => x.estado === 'corto' && x.quedan), pasados = musculos.filter((x) => x.estado === 'pasado' || (x.sobra && x.quedan));
  if (cortos.length && mini) out.push('⚡ ' + cortos.map((x) => x.musculo).join(', ') + ': van cortos, pero en el minicut no metas más series. Haz lo que queda y no te saltes días.');
  else if (cortos.length) {
    // No mandar a meter todo en un día: si la sesión pasaría de 25 series, lo que no cabe se deja
    const extra = cortos.reduce((s, x) => s + x.min - x.llega, 0), ses = sesiones.find((s) => s.id === cortos[0].dias[0]), total = ses ? ses.plan + extra : 0;
    out.push('➕ ' + cortos.map((x) => x.musculo + ' +' + (x.min - x.llega)).join(', ') + ': aunque hagas todo no llegan al mínimo. ' + (total > 25
      ? 'No metas todo en un día (' + ses.nombre + ' quedaría en ' + total + ' series): suma solo hasta ~25 y el resto déjalo. Una semana corta no te quita músculo; saltarte días seguidos sí.'
      : 'Súmalas en el próximo día que los tenga.'));
  }
  // Cortos sin día para recuperarlo: decirlo (antes salía «Vas bien»)
  const sinDia = musculos.filter((x) => x.estado === 'corto' && !x.quedan);
  if (sinDia.length) out.push('🔴 ' + sinDia.map((x) => x.musculo + ' ' + x.hechas + ' de ' + x.min).join(', ') + ': se quedaron cortos y ya no queda día esta semana. La próxima, no te saltes sus días' + (sinDia.some((x) => x.plan < x.min) ? ' (y si tu rutina no les alcanza, agrégales series en ✏️ Editar)' : '') + '.');
  if (pasados.length) out.push('➖ ' + pasados.map((x) => x.musculo).join(', ') + ': ' + 'se pasa' + (pasados.length > 1 ? 'n' : '') + ' del máximo (o se pasará' + (pasados.length > 1 ? 'n' : '') + ' si haces todo). Quita ahí primero, sobre todo si estás en corte.');
  const disparejo = musculos.filter((x) => x.reparto);
  if (disparejo.length) out.push('⚖️ ' + disparejo.map((x) => x.musculo).join(', ') + ': ' + 'muchas series en un mismo día. ' + 'Más de ~10 series de un músculo en una sesión rinden poco: repártelas en ~5-10 por día.');
  if (caidas.length) { const c = caidas[0]; out.push('📉 ' + c.nombre + ': bajaste de ' + c.de + ' a ' + c.a + ' reps entre la primera y la última serie. Descansa más entre series o quita la última: ya sobra volumen' + (caidas.length > 1 ? ' (y en ' + (caidas.length - 1) + ' más)' : '') + '.'); }
  const mucha = sesiones.filter((s) => s.estado === 'mucha' && s.viene);
  if (mucha.length) out.push('⏱ ' + mucha.map((s) => s.nombre + ' (' + s.plan + ')').join(', ') + ': más de 25 series. Usa «Tengo 45 min» en el Antes de entrenar o quita en los músculos pasados.');
  if (!out.length) out.push(quedan ? '✅ Vas bien: termina lo que queda tal cual, no hace falta agregar nada.' : '✅ Semana cumplida y en rango. Sube peso donde la app te marque ⬆ y descansa bien.');
  return out.slice(0, 3);
}

// Ids de los días que todavía se pueden hacer en la semana `sem`: las semanas pasadas ninguno, las futuras todos y la actual
// los de hoy al domingo (con los movidos y sin los descansos: sesionesDeFecha de src/estado.js). El core, cualquier día
export function porVenir(rutina, sem, semActual, hoy, sesionesDeFecha) {
  if (sem < semActual) return [];
  if (sem > semActual) return rutina.map((d) => d.id);
  const ids = rutina.filter((d) => d.id === 'core').map((d) => d.id), domingo = sumarDias(lunesDe(sem), 6);
  for (let f = hoy; f <= domingo; f = sumarDias(f, 1)) for (const d of sesionesDeFecha(f)) if (!ids.includes(d.id)) ids.push(d.id);
  return ids;
}

// Cómo llegó cada día de la semana `sem` hasta `hoy`: el sueño y la energía de 🚦 Antes de entrenar (dias[f].listo, 1-3) y,
// si no, el sueño por las horas anotadas en Hoy
export function recuperacionSemana(dias = {}, sem, hoy) {
  const sueno = [], energia = [], lunes = lunesDe(sem);
  for (let i = 0; i < 7; i++) {
    const f = sumarDias(lunes, i);
    if (f > hoy) break;
    const d = dias[f] || {}, l = d.listo || {}, s = l.sueno ?? suenoDeHoras(horasSueno(d.sueno));
    if (s != null) sueno.push(Number(s));
    if (l.energia != null) energia.push(Number(l.energia));
  }
  return { sueno, energia };
}
