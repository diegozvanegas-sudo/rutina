// 🔍 ¿Por qué me duele? y 🛡️ plan de cuidado de 2 semanas para una articulación (codo, hombro…). Sin DOM, para probarlo.
// Lo pinta src/react/pantallas/GymDolor.tsx; la meta del plan se engancha en metaSemaforo (src/vistas/gym.js).
// Guardado (se agrega a lo de antes):
//   e().cuidadoPlan = { codo: { desde: 'AAAA-MM-DD', hasta, sem, patron: 'tiron' | 'empuje' | 'ambos' } }
//   dias[fecha].dolor = { ejercicio: 0-10 } (durante el plan, en cada ejercicio que carga esa articulación)
//   dias[fecha].dolorManana = { codo: 0-10 } (cómo amaneció)
//   🦵 Vuelta suave (saliendo de una lesión): cuidadoPlan[zona] = { desde, hasta: null, sem, patron: 'ambos', vuelta: true }
import { sumarDias } from './fechas.js';
import { repsDe, numero, formatoPeso } from './gym.js';
import { ARTICULACIONES, articulacionesDe } from './articulaciones.js';

export const DIAS_PLAN = 14;
export const BAJA_PLAN = 0.25;       // 25 % menos de peso al empezar
export const DOLOR_OK = 3;           // hasta 3/10 se sigue
export const DOLOR_CAMBIAR = 6;      // 6/10 o más una vez (o 4+ dos veces): cambiar el ejercicio
export const DOLOR_VOLVER = 2;       // 2 entrenos seguidos con 2/10 o menos: volver a subir
export const PATRONES = { tiron: '🧲 Tirando', empuje: '🫸 Empujando', ambos: '↔️ Las dos' };

const sin = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const nombreZona = (z) => (ARTICULACIONES[z] || z).split(' ').slice(1).join(' ').toLowerCase();
export const tituloZona = (z) => ARTICULACIONES[z] || z;
// «del codo», «de la rodilla»
const FEMENINAS = ['rodilla', 'muneca', 'cadera', 'espalda'];
export const delZona = (z) => (FEMENINAS.includes(z) ? 'de la ' : 'del ') + nombreZona(z);

// Tirón (jalón, remo, dominada, bíceps) o empuje (press, fondos, pecho, tríceps) en el tren de arriba; null si no es ninguno
export function patronDe(ej) {
  if (!ej) return null;
  const n = sin(ej.nombre), m = sin(ej.musculo);
  if (/prensa|pierna|sentadilla|femoral|cuadricep|gluteo|pantorrilla|peso muerto|rumano|hip thrust/.test(n)) return null;
  if (m === 'triceps' || /tricep|frances|patada|copa|fondo|paralela|flexion|press|apertura|cruce|pec ?deck|militar|lateral/.test(n) || m === 'pecho') return 'empuje';
  if (m === 'biceps' || m === 'espalda' || /jalon|dominada|remo|pull|curl|bicep|martillo|predicador|face ?pull|posterior|encogimiento/.test(n)) return 'tiron';
  if (m === 'hombro') return 'empuje';
  return null;
}

// ¿Este ejercicio carga la articulación? Para el codo cuenta todo lo que tira o empuja con los brazos (remo y press también)
export function cargaZona(ej, zona) {
  if (!ej || ej.calentamiento) return false;
  if (articulacionesDe(ej).includes(zona)) return true;
  return zona === 'codo' && patronDe(ej) != null;
}

const buscarEj = (rutina, nombre) => {
  for (const d of rutina || []) for (const ej of d.ejercicios || []) if (ej.nombre === nombre) return ej;
  return null;
};

// Tirando o empujando: con qué tipo de ejercicio salen las molestias de esa articulación (y el dolor 0-10 de 4 o más)
export function patronDolor(molestias, rutina, zona) {
  const cuenta = { tiron: 0, empuje: 0 }, ejercicios = { tiron: [], empuje: [] };
  for (const m of molestias || []) {
    if (m.futbol || m.zona !== zona) continue;
    const p = patronDe(buscarEj(rutina, m.nombre));
    if (!p) continue;
    cuenta[p]++;
    if (!ejercicios[p].includes(m.nombre)) ejercicios[p].push(m.nombre);
  }
  const total = cuenta.tiron + cuenta.empuje;
  const patron = !total ? null : cuenta.tiron >= 2 * cuenta.empuje ? 'tiron' : cuenta.empuje >= 2 * cuenta.tiron ? 'empuje' : 'ambos';
  return { ...cuenta, total, patron, ejercicios };
}

// Qué suele pasar según cuándo duele (orientativo: no reemplaza a un fisioterapeuta)
const POR_PATRON = {
  codo: {
    tiron: 'Si duele tirando, suele ser la cara interna del codo (los flexores del antebrazo, «codo de golfista») o el tendón del bíceps. Ayuda: agarre neutro (palmas enfrentadas), no apretar la barra de más, no soltar el codo del todo estirado con peso y menos curls.',
    empuje: 'Si duele empujando, suele ser el tendón del tríceps (atrás) o la cara externa del codo. Ayuda: no trabar el codo fuerte arriba, dejar el francés y las extensiones por encima de la cabeza, y usar polea con cuerda o mancuernas con agarre neutro.',
    ambos: 'Si duele tirando y empujando, no es un ejercicio malo: es la carga total del codo. Primero baja las series de todo lo que lo carga (jalones, remos, curls, press, tríceps) y después ajusta las variantes.',
  },
  hombro: {
    tiron: 'Si duele tirando, revisa los agarres abiertos (remo y jalón abiertos, tras nuca): mejor agarre neutro y sin subir los hombros.',
    empuje: 'Si duele empujando, suele ser el press inclinado, los fondos o las laterales muy altas: baja menos la barra, mancuernas con agarre neutro y laterales hasta la altura del hombro.',
    ambos: 'Si duele tirando y empujando, es carga total del hombro: baja series de press, remos y laterales y fortalece el manguito rotador.',
  },
};
export const consejoPatron = (zona, patron) => ((POR_PATRON[zona] || {})[patron]) || '';

// 🔄 Qué hacer en vez de este ejercicio mientras duele (una sugerencia por tipo; '' si no hay una mejor)
const CAMBIOS = [
  [/predicador|scott/, 'Curl martillo con mancuerna (agarre neutro), liviano'],
  [/curl.*barra(?! z)|curl de barra/, 'Curl con barra Z o martillo, liviano'],
  [/frances|rompecraneo|skull|copa|por encima|tras nuca|overhead/, 'Extensión de tríceps en polea con cuerda (codos pegados)'],
  [/fondo|paralela/, 'Press cerrado en máquina o flexiones con agarre neutro'],
  [/jalon.*(abierto|ancho)|tras nuca/, 'Jalón con agarre neutro (palmas enfrentadas)'],
  [/dominada/, 'Jalón con agarre neutro, para poder bajar el peso'],
  [/remo.*(abierto|ancho)|hammer abierto/, 'Remo con agarre neutro (palmas enfrentadas)'],
  [/press.*barra|press de banca|press inclinado(?!.*mancuerna)/, 'Press con mancuernas y agarre neutro, sin bajar de más'],
  [/press militar|press de hombro/, 'Press de hombro con mancuernas y agarre neutro, sentado'],
];
export function cambioPorDolor(ej) {
  const n = sin(ej && ej.nombre);
  for (const [re, txt] of CAMBIOS) if (re.test(n)) return txt;
  return '';
}

// ---------- 🔍 Las causas más probables, con tus números ----------
// ctx = { sem, rutinaDe(s), molestias (molestiasRecientes), carga (cargaArticulaciones), cuidado (cuidadoDe), partidos }
// Devuelve [{ clave, icono, titulo, detalle }] de la más fuerte a la más suave
export function causasDolor(est, zona, ctx = {}) {
  const out = [], sem = ctx.sem || 1, rutinaDe = ctx.rutinaDe || (() => est.rutina || []);
  const semanas = est.semanas || {};
  const pat = patronDolor(ctx.molestias, rutinaDe(sem), zona);
  if (pat.patron) {
    const veces = pat.patron === 'ambos' ? 'tirando ' + pat.tiron + ' y empujando ' + pat.empuje : (pat.patron === 'tiron' ? 'tirando ' : 'empujando ') + pat[pat.patron] + ' de ' + pat.total;
    out.push({ clave: 'patron', icono: pat.patron === 'tiron' ? '🧲' : pat.patron === 'empuje' ? '🫸' : '↔️', titulo: 'Te duele ' + (pat.patron === 'ambos' ? 'tirando y empujando' : pat.patron === 'tiron' ? 'sobre todo tirando' : 'sobre todo empujando') + ' (' + veces + ' veces)', detalle: consejoPatron(zona, pat.patron) });
  }
  // Saltos de peso de 10 % o más en las últimas 3 semanas, en lo que carga esa articulación
  const saltos = [], bajas = [];
  for (let s = sem; s > sem - 3 && s >= 1; s--) {
    for (const d of rutinaDe(s) || []) for (const ej of d.ejercicios || []) {
      if (!cargaZona(ej, zona)) continue;
      for (const f of ej.filas || []) {
        const r = (semanas[s] || {})[f.id], p = numero(r && r.peso);
        if (!r) continue;
        const reps = repsDe(r.reps).filter((x) => x > 0);
        if (reps.length && f.unidad !== 's' && Math.min(...reps) < 6 && !bajas.some((b) => b.nombre === ej.nombre)) bajas.push({ nombre: ej.nombre, reps: Math.min(...reps), semana: s });
        if (p == null) continue;
        let antes = null;
        for (let k = s - 1; k >= 1 && k >= s - 4; k--) { const q = (semanas[k] || {})[f.id]; if (q && numero(q.peso) != null) { antes = q; break; } }
        const pa = numero(antes && antes.peso), u = r.unidad || 'kg';
        if (pa && (antes.unidad || 'kg') === u && p / pa - 1 >= 0.1 && !saltos.some((x) => x.nombre === ej.nombre))
          saltos.push({ nombre: ej.nombre, de: pa, a: p, u, sube: p / pa - 1, semana: s });
      }
    }
  }
  if (saltos.length) {
    saltos.sort((a, b) => b.sube - a.sube);
    out.push({ clave: 'salto', icono: '📈', titulo: 'Subiste el peso de golpe en ' + saltos.length + (saltos.length === 1 ? ' ejercicio' : ' ejercicios'),
      detalle: saltos.slice(0, 3).map((x) => x.nombre + ': ' + formatoPeso(x.de) + ' → ' + formatoPeso(x.a) + ' ' + x.u + ' (+' + Math.round(x.sube * 100) + ' %, semana ' + x.semana + ')').join(' · ') + '. El músculo se adapta en semanas; el tendón, en meses. Sube de a poco (2,5 kg o medio disco).' });
  }
  if (bajas.length) out.push({ clave: 'reps', icono: '🔢', titulo: 'Series de menos de 6 reps', detalle: bajas.slice(0, 3).map((x) => x.nombre + ' (' + x.reps + ')').join(' · ') + '. Pocas reps con mucho peso cargan el tendón más que el músculo. Mientras duela, 10-15 reps.' });
  // Volumen: series que cargan la articulación esta semana contra tu promedio
  const c = ctx.carga && (ctx.carga.zonas || []).find((x) => x.zona === zona);
  if (c && c.sube != null && c.sube >= 0.2) out.push({ clave: 'volumen', icono: '📊', titulo: 'Más series que de costumbre (+' + Math.round(c.sube * 100) + ' %)', detalle: c.series + ' series esta semana que cargan el ' + nombreZona(zona) + ', tu promedio es ' + Math.round(c.prom) + '. Sube máximo 10-20 % por semana.' });
  // Cuántos ejercicios del día lo cargan
  const porDia = (rutinaDe(sem) || []).map((d) => ({ d, n: (d.ejercicios || []).filter((ej) => cargaZona(ej, zona)).length })).sort((a, b) => b.n - a.n)[0];
  if (porDia && porDia.n >= 5) out.push({ clave: 'dia', icono: '🗓️', titulo: porDia.n + ' ejercicios del ' + (porDia.d.nombre || 'mismo día') + ' cargan el ' + nombreZona(zona), detalle: 'Es mucho para un tendón en una sesión. Quita 1-2 o pásalos a otro día mientras dure el dolor.' });
  // Recuperación
  const cu = ctx.cuidado || {}, rec = [];
  if (cu.deficit) rec.push('estás en déficit (bajando de peso)');
  if (cu.sueno != null && cu.sueno < 6.5) rec.push('duermes ' + String(cu.sueno).replace('.', ',') + ' h de promedio');
  if (cu.proteina && cu.proteina.conDato >= 4 && cu.proteina.cumplidos < cu.proteina.conDato / 2) rec.push('llegaste a la proteína ' + cu.proteina.cumplidos + ' de ' + cu.proteina.conDato + ' días');
  if ((ctx.partidos || 0) >= 2) rec.push(ctx.partidos + ' partidos esta semana');
  if (rec.length) out.push({ clave: 'recuperacion', icono: '😴', titulo: 'Recuperas menos', detalle: 'Esta semana ' + rec.join(', ') + '. Con menos recuperación el tendón aguanta menos carga: no es momento de subir.' });
  return out;
}

// ---------- 🛡️ El plan de 2 semanas ----------
export const planDe = (est, zona) => ((est.cuidadoPlan || {})[zona]) || null;
export function planesActivos(est, hoy) {
  return Object.entries(est.cuidadoPlan || {}).filter(([, p]) => p && p.desde <= hoy).map(([zona, p]) => ({ zona, ...p, dia: diasEntre(p.desde, hoy) + 1, vencido: !!p.hasta && hoy > p.hasta }));
}
const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
export function nuevoPlan(zona, hoy, sem, patron = 'ambos', vuelta = false) {
  if (vuelta) return { desde: hoy, hasta: null, sem, patron: 'ambos', vuelta: true };
  return { desde: hoy, hasta: sumarDias(hoy, DIAS_PLAN - 1), sem, patron: PATRONES[patron] ? patron : 'ambos' };
}
// ¿El plan de esa articulación toca este ejercicio? Con patrón tirando/empujando, solo los de ese tipo (y los que no son ninguno)
export function afectaPlan(ej, zona, plan) {
  if (!plan || !cargaZona(ej, zona)) return false;
  if (plan.patron === 'ambos') return true;
  const p = patronDe(ej);
  return !p || p === plan.patron;
}

// La meta con el plan encima: 25 % menos (solo la primera vez: lo anotado durante el plan ya viene bajado) y 12-15 reps
const redondear = (n, paso) => Math.round(n / paso) * paso;
export function metaPlan(meta, fila, ult, plan, zona, cambiar = false) {
  if (!meta || !plan) return meta;
  if (plan.vuelta) return meta;
  const peso = numero(ult && ult.peso), u = (ult && ult.unidad) || meta.unidad || 'kg', yaBajado = ult && ult.semana >= plan.sem;
  const min = fila && fila.unidad === 's' ? null : 12, n = (fila && fila.series) || 1;
  let p = peso;
  if (peso != null && !yaBajado) p = u === 'discos' ? Math.max(0.5, redondear(peso * (1 - BAJA_PLAN), 0.5)) : Math.max(0, redondear(peso * (1 - BAJA_PLAN), 0.5));
  const motivo = '🛡️ Plan ' + delZona(zona) + ': ' + (yaBajado ? 'el mismo peso' : Math.round(BAJA_PLAN * 100) + ' % menos') + ', 12-15 reps y 2-3 en reserva. Dolor hasta ' + DOLOR_OK + '/10 vale; más que eso, para.' + (cambiar ? ' Te dolió mucho aquí: cámbialo.' : '');
  if (p == null || min == null) return { ...meta, sube: false, plan: zona, motivo };
  const series = Array.from({ length: n }, () => min);
  return { ...meta, peso: p, unidad: u, sube: false, series, reps: 15, texto: formatoPeso(p) + ' ' + u + ' × 12-15', motivo, plan: zona };
}

// ---------- 📏 Dolor 0-10: qué decide el plan ----------
// Lee dias[f].dolor de los ejercicios que carga y dias[f].dolorManana[zona] desde que empezó.
// estado: 'empezar' (sin datos aún) · 'seguir' · 'aliviar' (amaneció peor) · 'volver' (listo para subir) · 'alargar' (pasaron 2 semanas y sigue)
export function decisionPlan(est, zona, hoy, rutina = est.rutina || []) {
  const plan = planDe(est, zona);
  if (!plan) return null;
  const entrenos = [], mananas = [], porEj = {};
  for (let f = plan.desde; f <= hoy; f = sumarDias(f, 1)) {
    const d = (est.dias || {})[f] || {};
    const vals = Object.entries(d.dolor || {}).filter(([nombre]) => { const ej = buscarEj(rutina, nombre); return !ej || cargaZona(ej, zona); });
    if (vals.length) entrenos.push({ fecha: f, max: Math.max(...vals.map(([, v]) => Number(v) || 0)) });
    for (const [nombre, v] of vals) (porEj[nombre] ??= []).push(Number(v) || 0);
    const m = (d.dolorManana || {})[zona];
    if (m != null) mananas.push({ fecha: f, v: Number(m) });
  }
  const cambiar = Object.entries(porEj).filter(([, l]) => l.some((v) => v >= DOLOR_CAMBIAR) || l.filter((v) => v >= 4).length >= 2).map(([n]) => n);
  const ultM = mananas[mananas.length - 1], antM = mananas[mananas.length - 2];
  const peor = ultM && ((antM && ultM.v >= antM.v + 2) || ultM.v >= 5);
  const dos = entrenos.slice(-2), bien = dos.length === 2 && dos.every((x) => x.max <= DOLOR_VOLVER) && (!ultM || ultM.v <= DOLOR_VOLVER);
  const dia = diasEntre(plan.desde, hoy) + 1, vencido = !!plan.hasta && hoy > plan.hasta;
  const base = { plan, dia, vencido, entrenos, mananas, cambiar };
  if (plan.vuelta) {
    const ult = entrenos[entrenos.length - 1], semana = Math.floor((dia - 1) / 7) + 1;
    if (peor || (ult && ult.max > DOLOR_OK)) return { ...base, semana, estado: 'aliviar', texto: (peor ? 'Amaneció peor (' + ultM.v + '/10)' : 'Te dolió ' + ult.max + '/10') + ': vuelve a tu último peso sin dolor y no subas esta semana.' };
    return { ...base, semana, estado: 'seguir', texto: (ult ? 'Último entreno: ' + ult.max + '/10. ' : '') + 'Sin dolor: sube de a poco, una vez cada ' + SEMANAS_ENTRE_SUBIDAS + ' semanas, ' + REPS_VUELTA + '-12 reps y lejos del fallo.' };
  }
  if (peor) return { ...base, estado: 'aliviar', texto: 'Amaneció peor (' + ultM.v + '/10). Hoy quita 1 serie de cada ejercicio que carga el ' + nombreZona(zona) + ' y no llegues al fallo.' };
  if (bien && dia >= 7) return { ...base, estado: 'volver', texto: '2 entrenos seguidos con dolor de ' + DOLOR_VOLVER + '/10 o menos: ya puedes volver a subir, de a 2,5 kg (o medio disco). Termina el plan.' };
  if (vencido) return { ...base, estado: 'alargar', texto: 'Pasaron 2 semanas y todavía duele. Alarga el plan 1 semana y, si no mejora, ve a un fisioterapeuta.' };
  if (!entrenos.length && !mananas.length) return { ...base, estado: 'empezar', texto: 'Anota el dolor de 0 a 10 en cada ejercicio que lo carga y cómo amanece. Con eso te digo si sigues, cambias el ejercicio o vuelves a subir.' };
  const ult = entrenos[entrenos.length - 1];
  return { ...base, estado: 'seguir', texto: (ult ? 'Último entreno: ' + ult.max + '/10. ' : '') + (bien ? 'Vas bien: sigue hasta cumplir la semana.' : 'Sigue con el plan: hasta ' + DOLOR_OK + '/10 vale si al otro día no amanece peor.') };
}

// ---------- 🦵 Vuelta suave: saliendo de una lesión, sin dolor y sin decaer ----------
// Sube solo si: la última subida fue hace 2 semanas o más, el dolor de los últimos entrenos fue 3/10 o menos (sin dato = sin
// dolor), mañana no hay partido y, si usas la lista de 🧘 movilidad, la marcaste hoy. Cada subida: medio disco o 2,5 kg.
// Reps de 10 a 12 (el tendón agradece reps medias y bajar lento)
export const SEMANAS_ENTRE_SUBIDAS = 2;
export const REPS_VUELTA = 10;
// ctx: { semanasDesdeSubida (null = nunca subió), dolorOk, partidoManana, calentado (null = no usa la lista) }
export function metaVuelta(meta, fila, ult, zona, ctx = {}) {
  if (!meta || !fila || fila.unidad === 's') return meta;
  const peso = numero(ult && ult.peso), u = (ult && ult.unidad) || meta.unidad || 'kg', z = delZona(zona);
  const reps = Math.max(REPS_VUELTA, Math.min(meta.reps || fila.min, 12));
  const base = { ...meta, plan: zona, vuelta: true, reps };
  const hecho = meta.sube || (ult && Math.max(0, ...repsDe(ult.reps)) >= 12);
  const igual = (motivo) => (peso == null ? { ...base, sube: false, motivo } : { ...base, sube: false, peso, unidad: u, texto: formatoPeso(peso) + ' ' + u + ' × ' + reps + '-12', motivo });
  if (!hecho) return igual('🦵 Vuelta suave ' + z + ': mismo peso, ' + reps + '-12 reps lejos del fallo. Cuando llegues a 12 sin dolor, subes.');
  const frena = !ctx.dolorOk ? 'te dolió hace poco' : ctx.partidoManana ? 'mañana hay fútbol' : ctx.calentado === false ? 'falta marcar 🧘 la movilidad de hoy'
    : ctx.semanasDesdeSubida != null && ctx.semanasDesdeSubida < SEMANAS_ENTRE_SUBIDAS ? 'subiste hace ' + ctx.semanasDesdeSubida + (ctx.semanasDesdeSubida === 1 ? ' semana' : ' semanas') : '';
  if (frena) return igual('🦵 Vuelta suave ' + z + ': hoy no sube (' + frena + '). Mismo peso, ' + reps + '-12 reps.');
  if (peso == null) return { ...base, motivo: '🦵 Vuelta suave ' + z + ': sube poquito.' };
  const nuevo = u === 'discos' ? peso + 0.5 : peso + 2.5;
  return { ...base, sube: true, peso: nuevo, unidad: u, texto: formatoPeso(nuevo) + ' ' + u + ' × ' + REPS_VUELTA, motivo: '🦵 Vuelta suave ' + z + ': sin dolor, sube ' + (u === 'discos' ? 'medio disco' : '2,5 kg') + ' y vuelve a ' + REPS_VUELTA + ' reps. Si duele más de ' + DOLOR_OK + '/10, vuelve al peso de antes.' };
}

// Dolor 0-10 → la molestia de siempre (para el semáforo, el historial y el análisis): 4-6 leve, 7+ fuerte
export const molestiaDeDolor = (n) => (n >= 7 ? 2 : n >= 4 ? 1 : 0);

// La articulación con plan activo que toca este ejercicio hoy (null si ninguna)
export function zonaPlanDe(est, ej, hoy) {
  for (const [zona, plan] of Object.entries(est.cuidadoPlan || {})) if (plan && plan.desde <= hoy && afectaPlan(ej, zona, plan)) return zona;
  return null;
}
