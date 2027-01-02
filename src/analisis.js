// Análisis al terminar el entreno: un resumen ejercicio por ejercicio para ver en la app y un prompt completo
// (sesión, historial, recuperación, fútbol, dieta) para pegar en Claude como si fuera un entrenador experto.
import { e, alCambiar } from './estado.js';
import { iso, sumarDias, lunesDe, fechaCorta, diasEntre } from './fechas.js';
import { historial, estancamiento, metaSesion, opcEj, registrosDeFila, repsDe, resumenSemana, formatoPeso, progresoMes, varianteEn, nombreConVariante } from './gym.js';
import { rutinaConExtras, semanaConExtras, extrasDeSemana } from './dia-extra.js';
import { rutinaDe, progresoSinPausas, filaDe } from './descarga.js';
import { enMini, diaEnMini, metaMini, objetivosDe, semanaMiniGym, RIR_MINI } from './minicut-gym.js';
import { disposicion, cargaFutbol, textoCarga, proteinaSemana, queTeHaceRendir } from './entrenador.js';
import { pesos, tendencia } from './dieta.js';
import { promedioSueno, partidos } from './registro.js';
import { pausaEn } from './futbol.js';
import { ritmoReal } from './meta-peso.js';
import { faseNutricional, topeSubidas, FASES, cargaArticulaciones, textoCarga as textoCargaArt, PROTEINA_MIN } from './progresion.js';
import { contextoUsuario, textoContexto } from './contexto.js';
import { contextoCuidado, semaforo, cuidarMeta, cambioEstancado, avisoReps, resumenArticulaciones, textoArticulacion, ICONO_SEMAFORO } from './articulaciones.js';

const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('es-CO');
const serie = (p) => formatoPeso(p.peso) + ' ' + p.unidad + ' × ' + p.reps;
// Fecha del día de la rutina en esa semana (sin día asignado, el lunes)
export const fechaDelDia = (d, sem) => sumarDias(lunesDe(sem), (Number(d.diaSemana) || 1) - 1);

// 🛡️ Lo que el semáforo de cada ejercicio necesita ese día (src/articulaciones.js): molestias de 14 días, sueño de 7,
// proteína de 7 y si estás bajando de peso. Se guarda por fecha hasta el próximo cambio de datos
const cacheCuidado = new Map();
let cacheDe = null;
alCambiar(() => cacheCuidado.clear());
export function cuidadoDe(fecha, est = e()) {
  if (cacheDe !== est) { cacheCuidado.clear(); cacheDe = est; }
  if (est === e() && cacheCuidado.has(fecha)) return cacheCuidado.get(fecha);
  const ultimos = Array.from({ length: 7 }, (_, i) => sumarDias(fecha, i - 6)), s = promedioSueno(est.dias || {}, ultimos);
  let proteina = null;
  try { const p = est === e() ? proteinaSemana(fecha) : null; if (p) { const con = p.dias.filter((d) => d && d.comido > 0); proteina = { conDato: con.length, cumplidos: con.filter((d) => d.parte >= 0.9).length }; } } catch { proteina = null; }
  const lista = pesos(est.dias).filter((x) => x.fecha <= fecha), prom = tendencia(lista), meta = (((est.dieta || {}).config) || {}).meta;
  const ctx = contextoCuidado(est, fecha, { sueno: s && s.noches >= 3 ? s.horas : null, proteina, ritmo: ritmoReal(lista, fecha), quiereBajar: !!(meta && prom && prom > meta + 0.5) });
  if (est === e()) cacheCuidado.set(fecha, ctx);
  return ctx;
}

// Cada ejercicio del día: récord, subió, igual, bajó o estancado, y la meta para la próxima vez
export function resumenEjercicios(d, sem, est = e()) {
  const regs = est.semanas[sem] || {};
  // ⚡ En el minicut la próxima vez repite el peso (si todavía dura): mismo criterio que src/peso-hoy.js
  const enEste = diaEnMini(d, sem, est), sigueMini = enEste && enMini(est, sumarDias(fechaDelDia(d, sem), 7));
  return d.ejercicios.map((ej) => {
    const fila = ej.filas[0], reg = fila ? registrosDeFila(regs, fila).at(-1) : null, v = varianteEn(ej, regs);
    const hist = historial(est.semanas, rutinaConExtras(est), ej, 0, sem, v), hoy = hist.find((p) => p.semana === sem), antes = hist.filter((p) => p.semana !== sem);
    const previo = antes.at(-1), mejorAntes = antes.length ? Math.max(...antes.map((p) => p.rm)) : null, parado = enEste ? null : estancamiento(hist.filter((p) => !p.semana || !semanaMiniGym(p.semana, est)));
    const hechas = ej.filas.reduce((s, f) => s + registrosDeFila(regs, f).reduce((n, r) => n + repsDe(r.reps).length, 0), 0);
    const plan = ej.filas.reduce((s, f) => s + filaDe(f, sem, est).series, 0);
    let estado = 'sin-dato';
    if (hoy && mejorAntes == null) estado = 'primera';
    else if (hoy && hoy.rm > mejorAntes + 0.05) estado = 'record';
    else if (hoy && previo) estado = hoy.rm > previo.rm + 0.05 ? 'sube' : hoy.rm < previo.rm - 0.05 ? 'baja' : parado && parado.estancado ? 'estancado' : 'igual';
    // La meta de la próxima vez con el semáforo (molestias de hoy incluidas) y, si lleva 4 semanas o más sin récord, qué cambiar
    const ctx = cuidadoDe(fechaDelDia(d, sem), est), sem0 = ej.calentamiento ? null : semaforo(ej, ctx);
    const suave = sigueMini && !ej.calentamiento && (!sem0 || sem0.nivel === 'verde') ? metaMini(filaDe(fila, sem, est), reg) : null;
    const meta = suave || (fila && reg ? cuidarMeta(metaSesion(fila, reg, opcEj(ej, reg)), fila, reg, sem0) : null), semanasParado = parado ? parado.semanas : 0;
    return { nombre: nombreConVariante(ej, v), musculo: ej.musculo, estado, hoy, previo, hechas, plan, rir: reg ? reg.rir : null, semanasParado,
      meta: meta ? meta.texto : '', cambio: hoy && previo ? (hoy.rm - previo.rm) / previo.rm : null, hist: hist.slice(-6),
      semaforo: sem0, cambiar: cambioEstancado(ej, semanasParado), avisoReps: avisoReps(ej, fila) };
  });
}
export { ICONO_SEMAFORO };
export const ICONO_ESTADO = { record: '🏆', primera: '🆕', sube: '⬆️', igual: '➖', baja: '⬇️', estancado: '⚠️', 'sin-dato': '⏳' };
export const TEXTO_ESTADO = { record: 'Récord', primera: 'Primera vez', sube: 'Subió', igual: 'Igual', baja: 'Bajó', estancado: 'Estancado', 'sin-dato': 'Sin anotar' };

// Recuperación y contexto de los últimos días, en frases cortas
export function contexto(fecha, est = e()) {
  const lineas = [], ultimos = (n) => Array.from({ length: n }, (_, i) => sumarDias(fecha, i - n + 1));
  const disp = disposicion(fecha);
  lineas.push('Disposición del día: ' + disp.titulo + ' (' + disp.puntos + '/100)' + (disp.razones.length ? ' · ' + disp.razones.join(', ') : ''));
  const sueno = promedioSueno(est.dias, ultimos(7));
  if (sueno) lineas.push('Sueño, últimos 7 días: ' + f1(sueno.horas) + ' h de promedio (' + sueno.noches + ' noches anotadas)');
  const lista = pesos(est.dias).filter((x) => x.fecha <= fecha), prom = tendencia(lista), hace = tendencia(lista.filter((x) => x.fecha <= sumarDias(fecha, -28)));
  const c = (est.dieta || {}).config || {};
  if (prom) lineas.push('Peso corporal: ' + f1(prom) + ' kg (promedio de 7 registros)' + (hace ? ', ' + (prom - hace > 0 ? '+' : '') + f1(prom - hace) + ' kg en 4 semanas' : '') + (c.meta ? ' · meta ' + f1(c.meta) + ' kg' : '') + (c.estatura ? ' · estatura ' + c.estatura + ' cm' : ''));
  const ritmo = ritmoReal(lista, fecha);
  if (ritmo != null) lineas.push('Ritmo del peso: ' + (ritmo > 0 ? '+' : '') + f1(ritmo) + ' kg por semana (' + (ritmo <= -0.15 ? 'en déficit, bajando' : ritmo >= 0.15 ? 'en superávit, subiendo' : 'estable, mantenimiento') + ')');
  const prot = proteinaSemana(fecha);
  if (prot && prot.gramos) lineas.push('Proteína, últimos 7 días: ' + Math.round(prot.gramos) + ' g/día de promedio, ' + prot.cumplidos + ' de 7 días llegó a la meta');
  const carga = cargaFutbol(fecha);
  if (carga && carga.ratio != null) lineas.push(textoCarga(carga));
  const juegos = partidos(est).filter((p) => p.fecha <= fecha && p.fecha > sumarDias(fecha, -14));
  if (juegos.length) lineas.push('Fútbol, últimos 14 días: ' + juegos.map((p) => fechaCorta(p.fecha) + ' ' + (p.minutos || '?') + ' min, esfuerzo ' + (p.rpe || '?') + '/10' + ((p.molestias || []).length ? ', molestia: ' + p.molestias.join(', ').toLowerCase() : '')).join(' · '));
  const futbol = (est.config.futbol || []).map((n) => ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'][n]);
  const pausa = pausaEn(est.config, fecha);
  if (pausa) lineas.push('Fútbol en pausa desde el ' + fechaCorta(pausa.desde) + (pausa.hasta ? ', vuelve el ' + fechaCorta(pausa.hasta) : ', sin fecha de regreso') + ': por ahora no está jugando');
  else if (futbol.length) lineas.push('Juega fútbol los ' + futbol.join(' y '));
  for (const x of queTeHaceRendir(fecha).factores) if (x.texto) lineas.push('Qué le hace rendir: ' + x.texto);
  return lineas;
}

// Series por músculo de la semana contra el rango objetivo
export const volumenSemana = (sem, est = e()) => Object.entries(resumenSemana(rutinaDe([...est.rutina.filter((d) => d.id !== 'core'), ...extrasDeSemana(est, sem)], sem, est), est.semanas[sem] || {}, objetivosDe(sem, est)).musculos)
  .map(([m, x]) => m + ' ' + x.hechas + '/' + x.plan + ' (objetivo ' + x.min + '-' + x.max + ', ' + x.estado.toLowerCase() + ')');

export function promptEntreno(d, sem, textoDia, est = e()) {
  const fecha = fechaDelDia(d, sem), ejercicios = resumenEjercicios(d, sem, est), mes = progresoSinPausas(est, rutinaConExtras(est), sem);
  const lineaEj = (x) => '- ' + x.nombre + ' (' + x.musculo + '): ' + TEXTO_ESTADO[x.estado] + (x.hoy ? ', mejor serie ' + serie(x.hoy) + ' (1RM estimado ' + f1(x.hoy.rm) + ')' : '') +
    (x.previo ? ', la vez anterior ' + serie(x.previo) : '') + ', series ' + x.hechas + '/' + x.plan + (x.rir != null ? ', reps en reserva al final: ' + (x.rir >= 4 ? '4 o más' : x.rir) : '') +
    (x.semanasParado >= 2 ? ', ' + x.semanasParado + ' entrenos sin superar su marca' : '') + (x.meta ? '. Meta que propone la app: ' + x.meta : '') +
    (x.semaforo && x.semaforo.razones.length ? '. Semáforo ' + x.semaforo.nivel + ': ' + x.semaforo.razones.join(', ') : '') +
    (x.cambiar ? '. La app sugiere cambiar algo: ' + x.cambiar : '') + (x.avisoReps ? '. Ojo: ' + x.avisoReps : '') +
    (x.hist.length > 1 ? '\n  Historial (semana: mejor serie): ' + x.hist.map((p) => (p.semana ? 'S' + p.semana : 'antes') + ' ' + serie(p)).join(' → ') : '');
  return [
    'Eres mi entrenador personal: experto en fuerza e hipertrofia, recomposición corporal, prevención de lesiones y preparación física para fútbol amateur.',
    'Mi prioridad es progresar poco a poco y sin lesionarme: cuidar codos, hombros, rodillas y tobillos vale más que un récord. Ten en cuenta lo que como.',
    'Analiza mi entrenamiento de hoy con todos mis datos y dame un análisis completo, honesto y práctico. Respóndeme en español, claro y directo.',
    '',
    '## Lo que necesito',
    '1. Veredicto de la sesión en 2-3 frases: ¿fue buena, normal o mala, y por qué?',
    '2. Ejercicio por ejercicio: qué pasó, qué significa y la meta exacta para la próxima vez (peso × reps).',
    '3. Estancamientos y fatiga: ¿toca semana de descarga? Si sí, cuál conviene (mitad de las series con el mismo peso o bajar el peso) y por cuánto tiempo.',
    '4. Volumen: ¿qué músculos van cortos o pasados de series esta semana y qué moverías?',
    '5. Recuperación: sueño, proteína, peso corporal y fútbol. ¿Qué me está frenando?',
    '6. Predicción: dónde voy a estar en 4 y 8 semanas en los ejercicios principales y en el peso corporal si sigo así.',
    '7. Articulaciones: según mis molestias y lo que entreno, ¿qué ejercicio o rango de reps cambiarías para cuidar codos, hombros, rodillas y tobillos? Dame 2-3 ejercicios de fortalecimiento (dosis exacta) para meter en la semana.',
    '8. Progresión prudente: confirma o corrige la meta de cada ejercicio con esta regla: no subir peso con molestia, con mal sueño o comiendo poca proteína; en déficit, mantener la fuerza ya es ganar; nunca más de 2,5-5 % por semana.',
    '9. Las 3 acciones más importantes para la próxima semana, concretas.',
    'Si te falta un dato para concluir algo, dilo y no lo inventes. Si ves una señal de lesión o sobreentrenamiento, ponla de primera.',
    '',
    '## Sesión de hoy (' + fecha + ')',
    textoDia,
    '',
    '## Ejercicios con su historial',
    ...ejercicios.map(lineaEj),
    '',
    '## Volumen de la semana ' + sem + ' (series hechas/planeadas por músculo)',
    ...volumenSemana(sem, est).map((x) => '- ' + x),
    '',
    '## Progreso del último mes (1RM estimado)',
    ...(mes.length ? mes.map((x) => '- ' + x.nombre + ': ' + (x.cambio > 0 ? '+' : '') + f1(x.cambio * 100) + ' %' + (x.est && x.est.estancado ? ' (estancado ' + x.est.semanas + ' entrenos)' : '')) : ['- Aún hay pocas semanas para comparar']),
    '',
    '## Articulaciones: molestias de los últimos 14 días',
    ...(() => { const r = resumenArticulaciones(cuidadoDe(fecha, est).molestias); return r.length ? r.map((x) => '- ' + textoArticulacion(x)) : ['- Ninguna anotada (en el gym se marcan con 🤕 en cada ejercicio)']; })(),
    '',
    '## Carga por articulación esta semana (series hechas; fútbol estimado en 1 serie cada 15 min; promedio de las 4 semanas anteriores)',
    ...(() => { const c = cargaArticulaciones(est, sem, (s) => semanaConExtras(est, s), cuidadoDe(fecha, est).molestias); return c.zonas.length ? c.zonas.map((x) => '- ' + textoCargaArt(x)) : ['- Sin series anotadas esta semana']; })(),
    '',
    '## Fase de la comida y tope de subidas que usa la app',
    '- ' + lineaFase(fecha, est),
    '',
    '## Recuperación y contexto',
    ...contexto(fecha, est).map((x) => '- ' + x),
    '',
    ...textoContexto(contextoUsuario(est, fecha, { tipo: 'sesion', fase: faseDe(fecha, est) })),
  ].join('\n');
}

// 🎚️ La fase (corte, mantener, volumen), la proteína por kg y cuántos ejercicios suben por sesión (src/progresion.js)
// { fase, peso, meta, ritmo, gkg, tope, proteinaBaja }: la proteína por kg es el promedio de los días con comida anotada (4 o más de 7)
export function faseDe(fecha, est = e()) {
  const lista = pesos(est.dias).filter((x) => x.fecha <= fecha), peso = tendencia(lista), meta = (((est.dieta || {}).config) || {}).meta, ritmo = ritmoReal(lista, fecha);
  const fase = faseNutricional({ peso, meta, ritmo });
  let gkg = null;
  try { const p = est === e() ? proteinaSemana(fecha) : null, con = p ? p.dias.filter((d) => d && d.comido > 0) : []; if (peso && con.length >= 4) gkg = con.reduce((s, d) => s + d.comido, 0) / con.length / peso; } catch { gkg = null; }
  // ⚡ mini: el día del minicut (1, 2…); ahí nadie sube de peso
  const k = (est.dieta || {}).corte, mini = k && k.tipo === 'mini' && enMini(est, fecha) ? { mini: diasEntre(k.inicio, fecha) + 1, miniFin: sumarDias(k.fin, -1), tope: 0 } : null;
  return { fase: mini ? 'corte' : fase, peso, meta, ritmo, gkg, ...topeSubidas(fase, gkg), ...mini };
}
export function lineaFase(fecha, est = e()) {
  const { fase, peso, meta, gkg, ...t } = faseDe(fecha, est);
  const comida = t.mini ? '⚡ Minicut de 3 semanas, día ' + t.mini + ', hasta el ' + fechaCorta(t.miniFin) : FASES[fase].nombre;
  return comida + (meta ? ' (meta ' + f1(meta) + ' kg' + (peso ? ', vas en ' + f1(peso) + ' kg' : '') + ')' : '') + (t.mini ? ': un tercio menos de series, mismo peso, ' + RIR_MINI + ' reps en reserva y ningún ejercicio sube; mantener la fuerza es el objetivo' : ': suben máximo ' + t.tope + ' ejercicios por sesión y +5 % por vez') +
    (gkg != null ? '; proteína ' + f1(gkg) + ' g/kg (meta ' + f1(PROTEINA_MIN) + ')' : '; proteína sin datos suficientes') + '.';
}
