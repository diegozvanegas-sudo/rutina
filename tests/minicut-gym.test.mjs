// ⚡ El minicut conectado con el Gym (src/minicut-gym.js): las mismas series en toda la app, sin subir de peso, y todo vuelve al terminar
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lunesDe, sumarDias } from '../src/fechas.js';
import { filaDe, ejDe, rutinaDe, sinPausas, sugerirDescarga } from '../src/descarga.js';
import { resumenSemana, estadoFila } from '../src/gym.js';
import { resumenSemanaGym } from '../src/resumen-semana-gym.js';
import { revisionSemana } from '../src/revision-gym.js';
import { csvGym } from '../src/csv.js';
import { enMini, diaEnMini, fechaDeSesion, filasMini, semanaMiniGym, objetivosDe } from '../src/minicut-gym.js';
import { momento, metaDe, decisionFila, subidasDelDia, olvidarSubidas } from '../src/peso-hoy.js';
import { siguienteSerie } from '../src/decision-gym.js';
import { resumenEjercicios, faseDe, lineaFase } from '../src/analisis.js';
import { contextoUsuario } from '../src/contexto.js';
import { revisionDieta } from '../src/dieta.js';
import { recomendar } from '../src/control.js';
import { resumenDia } from '../src/imagen.js';
import { resumenRutina } from '../src/imagen-rutina.js';
import { e } from '../src/estado.js';
import { terminarCorte } from '../src/corte.js';

e(); // el estado fija cuál es la semana 1: antes de calcular fechas
const SEM = 10, L = lunesDe(SEM);
const fila = (id, series, mas = {}) => ({ id, tipo: 'Series', esquema: series + '×8-10', series, min: 8, max: 10, descanso: 90, ...mas });
const dia = (id, n, filas, mas = {}) => ({ id, nombre: id, diaSemana: n, ejercicios: [{ id: 'e' + id, nombre: 'Remo ' + id, musculo: 'Espalda', filas }], ...mas });
// Lunes: 4 series · miércoles (pierna): top 1 + back-off 3 · viernes: 3 series y un calentamiento · core: 3 series
function estado(inicio, fin, mas = {}) {
  const rutina = [dia('a', 1, [fila('fa', 4)]), dia('b', 3, [fila('fb1', 1), fila('fb2', 3)], { calentamiento: 'pierna' }), dia('c', 5, [fila('fc', 3)]), dia('core', null, [fila('fk', 3)])];
  rutina[2].ejercicios.push({ id: 'cal', nombre: 'Bici', musculo: 'Cardio', calentamiento: true, filas: [fila('fcal', 3)] });
  return { rutina, semanas: {}, dias: {}, descargas: {}, config: { futbol: [] }, dieta: { config: {}, planes: {}, alimentos: [], ...(inicio ? { corte: { tipo: 'mini', semanas: 3, inicio, fin, peso: 91, antes: { planes: {} } } } : {}) }, ...mas };
}
const completo = (mas) => estado(L, sumarDias(L, 21), mas);
const series = (est, sem = SEM) => rutinaDe(est.rutina, sem, est).map((d) => d.ejercicios.map((ej) => ej.filas.map((f) => f.series)));
const todas = (est, sem) => resumenSemana(rutinaDe(est.rutina, sem, est)).plan;

test('un tercio menos de series; el calentamiento y el core quedan igual y la rutina guardada no cambia', () => {
  const est = completo(), antes = JSON.stringify(est.rutina);
  assert.deepEqual(series(est), [[[3]], [[1, 2]], [[2], [3]], [[3]]]);
  assert.equal(JSON.stringify(est.rutina), antes);
  // Una fila y un ejercicio sueltos dicen lo mismo que el día entero
  assert.equal(filaDe(est.rutina[0].ejercicios[0].filas[0], SEM, est).series, 3);
  assert.deepEqual(ejDe(est.rutina[1].ejercicios[0], SEM, est).filas.map((f) => f.series), [1, 2]);
  assert.equal(filaDe(est.rutina[3].ejercicios[0].filas[0], SEM, est).series, 3);
});

test('pasar dos veces por el molde no recorta dos veces', () => {
  const est = completo(), una = rutinaDe(est.rutina, SEM, est);
  assert.equal(filaDe(una[0].ejercicios[0].filas[0], SEM, est).series, 3);
});

test('solo los días dentro del minicut: empieza un viernes y el lunes de esa semana no cambia; termina y vuelve sola', () => {
  const est = estado(sumarDias(L, 4), sumarDias(L, 25));
  assert.deepEqual(series(est), [[[4]], [[1, 3]], [[2], [3]], [[3]]]);
  assert.equal(semanaMiniGym(SEM, est), false); // menos de media semana: no es «semana de minicut»
  // Última semana: el día de fin (viernes) ya no está incluido
  assert.deepEqual(series(est, SEM + 3).slice(0, 3), [[[3]], [[1, 2]], [[3], [3]]]);
  assert.equal(todas(est, SEM + 4), todas(estado(), SEM + 4));
  assert.equal(todas(est, SEM - 1), todas(estado(), SEM - 1)); // las semanas de antes no cambian
});

test('sin minicut, o con el corte de 6 semanas, la rutina es la misma', () => {
  const sin = estado(), agresivo = completo();
  delete agresivo.dieta.corte.tipo;
  for (const est of [sin, agresivo, { ...sin, dieta: undefined }]) {
    assert.equal(rutinaDe(est.rutina, SEM, est), est.rutina);
    assert.equal(filaDe(est.rutina[0].ejercicios[0].filas[0], SEM, est), est.rutina[0].ejercicios[0].filas[0]);
  }
});

test('la descarga manda y no se recorta dos veces; el descanso total deja 0', () => {
  assert.deepEqual(series(completo({ descargas: { [SEM]: true } }))[0], [[2]]);
  assert.deepEqual(series(completo({ descargas: { [SEM]: 'descanso' } }))[0], [[0]]);
});

test('pierna y partido el mismo día: máximo 2 series por ejercicio; con el fútbol en pausa, lo normal', () => {
  const est = completo({ config: { futbol: [3] } });
  est.rutina[1].ejercicios[0].filas = [fila('fb2', 5)];
  assert.deepEqual(series(est)[1], [[2]]);
  est.config.futbolPausas = [{ desde: L }];
  assert.deepEqual(series(est)[1], [[3]]);
  assert.deepEqual(filasMini({ filas: [fila('x', 1), fila('y', 3)] }, true).map((f) => f.series), [1, 1]);
});
test('se cuenta el ejercicio entero y el top es lo último que se quita', () => {
  const de = (...n) => filasMini({ filas: n.map((x, i) => fila('f' + i, x)) }).map((f) => f.series);
  assert.deepEqual([de(1, 2), de(1, 3), de(2, 2), de(1, 1), de(1), de(1, 1, 1), de(3, 3)], [[1, 1], [1, 2], [2, 1], [1, 1], [1], [1, 1, 1], [3, 1]]);
});

test('un entreno movido cuenta el día en que se hace', () => {
  const est = estado(sumarDias(L, 4), sumarDias(L, 25), { dias: { [L]: { descanso: true, movido: sumarDias(L, 5) } } });
  assert.equal(fechaDeSesion(est.rutina[0], SEM, est), sumarDias(L, 5));
  assert.equal(diaEnMini(est.rutina[0], SEM, est), true);
  assert.deepEqual(series(est)[0], [[3]]);
});

test('al terminar, esos días siguen con sus series; otro minicut después no los borra', () => {
  const est = completo();
  terminarCorte(est.dieta, 88, sumarDias(L, 9)); // antes de tiempo: miércoles de la semana 2
  assert.deepEqual(series(est)[0], [[3]]);
  assert.deepEqual([series(est, SEM + 1)[0], series(est, SEM + 1)[2]], [[[3]], [[3], [3]]]);
  const otro = sumarDias(L, 70);
  est.dieta.corte = { tipo: 'mini', semanas: 3, inicio: otro, fin: sumarDias(otro, 21), antes: { planes: {} } };
  assert.ok(enMini(est, L) && enMini(est, otro));
  // Cerrado tarde: los días después de las 3 semanas ya eran normales y siguen así
  terminarCorte(est.dieta, 88, sumarDias(otro, 30));
  assert.equal(enMini(est, sumarDias(otro, 21)), false);
  // Empezado y terminado el mismo día: no deja rastro
  const nada = completo();
  terminarCorte(nada.dieta, 91, L);
  assert.equal(nada.dieta.minis, undefined);
});

const conHistoria = (est, n = 5, reps = '10 10 10 10') => { for (let s = SEM - n; s < SEM; s++) est.semanas[s] = { fa: { peso: '60', reps, unidad: 'kg', rir: 1 } }; return est; };
const decidir = (est, sem = SEM) => {
  olvidarSubidas();
  const d = est.rutina[0], ej = d.ejercicios[0], f = ej.filas[0], ult = est.semanas[sem - 1].fa, fecha = lunesDe(sem);
  const c = momento(est, sem, { actual: sem, hoy: fecha }), meta = metaDe(c, f, ult);
  return { meta, dec: decisionFila(c, ej, f, 0, null, meta, ult), sub: subidasDelDia(c, d) };
};
test('el peso: donde tocaba subir, en el minicut se repite con una serie menos y 2-3 en reserva', () => {
  const normal = decidir(conHistoria(estado(), 1));
  assert.ok(normal.meta.sube && normal.meta.peso > 60);
  const { meta, dec, sub } = decidir(conHistoria(completo(), 1));
  assert.deepEqual([meta.peso, meta.sube, meta.series], [60, false, [10, 10, 10]]);
  assert.equal(dec.accion, 'mantener');
  assert.deepEqual(dec.rir, { min: 2, max: 3 });
  assert.match(dec.porque, /Minicut/);
  assert.equal(sub.tope, 0);
  assert.equal(sub.permitidos.size, 0);
});
test('5 entrenos con lo mismo: normal pide bajar; en el minicut no, y esas semanas no cuentan como estancado', () => {
  assert.equal(decidir(conHistoria(estado(), 6, '9 9 9 9')).dec.accion, 'baja');
  assert.equal(decidir(conHistoria(completo(), 6, '9 9 9 9')).dec.accion, 'mantener');
  const est = estado(sumarDias(L, -21), L);
  conHistoria(est, 3);
  assert.deepEqual(Object.keys(sinPausas(est.semanas, est)), []);
  assert.equal(sugerirDescarga(SEM, conHistoria(completo(), 7)), null);
  assert.ok(sugerirDescarga(SEM, conHistoria(estado(), 7)));
});
test('lo que cuida una articulación sigue mandando: con molestia fuerte hoy pide menos peso', () => {
  const con = (est) => { conHistoria(est, 1); est.dias[L] = { molestias: { 'Remo a': 2 } }; return decidir(est).meta; };
  assert.equal(con(completo()).peso, con(estado()).peso);
  assert.ok(con(completo()).peso < 60);
});
test('tras una serie fácil, en el minicut no pide apretar más', () => {
  const x = { fila: fila('z', 3), reg: { peso: '60', reps: '13', rirs: [4], unidad: 'kg' } };
  assert.equal(siguienteSerie(x).tipo, 'mas');
  assert.equal(siguienteSerie({ ...x, mini: true }), null);
});

test('las imágenes y el análisis cuentan las mismas series', () => {
  const est = completo();
  est.semanas[SEM] = { fa: { peso: '60', reps: '10 10 10', unidad: 'kg' } };
  const img = resumenDia(est.rutina[0], SEM, est);
  assert.deepEqual([img.ejercicios[0].filas[0].hechas, img.ejercicios[0].filas[0].plan], [3, 3]);
  const sem = resumenRutina(SEM, est);
  assert.equal(sem.totales.series, todas(est, SEM));
  assert.equal(sem.dias[0].entrenos[0].series, 3);
  const [r] = resumenEjercicios(est.rutina[0], SEM, est);
  assert.deepEqual([r.hechas, r.plan], [3, 3]);
  assert.match(r.meta, /^60 kg × 10 10 10$/); // la próxima también es de minicut
});

test('todo lo que cuenta series dice lo mismo: color, resumen de la semana, CSV y mínimos por músculo', () => {
  const est = completo();
  est.semanas[SEM - 1] = { fa: { peso: '60', reps: '10 10 10 10', unidad: 'kg' } };
  est.semanas[SEM] = { fa: { peso: '60', reps: '10 10 10', unidad: 'kg' } };
  // Tope del rango en todas: normal es «sube»; en el minicut, completo
  const f = est.rutina[0].ejercicios[0].filas[0], reg = est.semanas[SEM].fa;
  assert.equal(estadoFila(filaDe(f, SEM, est), reg).color, 'completo');
  assert.equal(estadoFila(filaDe({ ...f, series: 3 }, SEM, estado()), reg).color, 'sube');
  assert.equal(resumenDia(est.rutina[0], SEM, est).ejercicios[0].filas[0].color, 'completo');
  const r = resumenSemanaGym({ rutina: est.rutina, semanas: est.semanas, sem: SEM, filaEn: (x) => filaDe(x, SEM, est) });
  assert.equal(r.filas[0].cambio, 'igual'); // una serie menos no es «bajó»
  assert.match(r.filas[0].proxima.texto, /Minicut: mismo peso \(60 kg\)/);
  assert.equal(r.suben, 0);
  assert.match(csvGym(est), /10 · 10 · 10;3;3;Completo/);
  assert.deepEqual(objetivosDe(SEM, { ...est, config: { objetivos: { Espalda: [12, 20] } } }).Espalda, [8, 20]);
  assert.equal(objetivosDe(SEM, estado()), undefined);
});
test('estancado antes y después: las semanas de minicut no suman', () => {
  const est = estado(sumarDias(L, -21), L), igual = { fa: { peso: '60', reps: '9 9 9', unidad: 'kg' } };
  for (let s = SEM - 4; s <= SEM; s++) est.semanas[s] = JSON.parse(JSON.stringify(igual));
  assert.equal(resumenEjercicios(est.rutina[0], SEM, est)[0].semanasParado, 1);
  const sin = { ...est, dieta: undefined };
  assert.equal(resumenEjercicios(sin.rutina[0], SEM, sin)[0].semanasParado, 4);
});
test('🧭 Revisión: normal pide sumar lo que falta; en el minicut no', () => {
  const x = { rutina: estado().rutina, objetivos: { _: [12, 20] }, porVenir: ['c'] };
  assert.match(revisionSemana(x).consejos.join(' '), /Súmalas/);
  const r = revisionSemana({ ...x, mini: true });
  assert.doesNotMatch(r.consejos.join(' ') + r.musculos.map((m) => m.consejo).join(' '), /Súmalas|: suma \d/);
  assert.match(r.consejos[0], /minicut/);
});
test('la primera semana, aunque empiece un viernes, ya no sugiere una descarga', () => {
  assert.equal(sugerirDescarga(SEM, conHistoria(estado(sumarDias(L, 4), sumarDias(L, 25)), 7)), null);
});

test('la IA y la fase lo saben', () => {
  const est = completo(), f = faseDe(sumarDias(L, 2), est);
  assert.deepEqual([f.mini, f.tope, f.miniFin], [3, 0, sumarDias(L, 20)]);
  assert.match(lineaFase(L, est), /Minicut de 3 semanas, día 1.*ningún ejercicio sube/);
  assert.deepEqual(contextoUsuario(est, L, { fase: f }).plan.minicut.v, { dia: 3, hasta: sumarDias(L, 20), series: 'un tercio menos', subirPeso: false });
  assert.equal(faseDe(L, estado()).mini, undefined);
  assert.equal(contextoUsuario(estado(), L, { fase: faseDe(L, estado()) }).plan.minicut, undefined);
});

test('Dieta: la primera semana no toca la comida y después nunca quita más', () => {
  const hoy = sumarDias(L, 15), lista = Array.from({ length: 14 }, (_, i) => ({ fecha: sumarDias(hoy, i - 13), peso: 90 }));
  const dias = { [sumarDias(hoy, -14)]: { medidas: { cintura: 95 } }, [hoy]: { medidas: { cintura: 95 } } };
  assert.equal(revisionDieta({ lista, dias }, hoy).gramos, -40);
  const r = revisionDieta({ lista, dias, mini: 16 }, hoy);
  assert.deepEqual([r.tipo, r.gramos], ['mini', 0]);
  const baja = lista.map((x, i) => ({ ...x, peso: i < 7 ? 91 : 89.5 }));
  assert.equal(revisionDieta({ lista: baja, dias, mini: 5 }, hoy).gramos, 0);
  assert.equal(revisionDieta({ lista: baja, dias, mini: 16 }, hoy).gramos, 40); // muy rápido: comer un poco más sí
  const x = { pesajes: 6, bajar: true, cambio: -1.5, gym: {}, va: 'muy-rapido' };
  assert.match(recomendar(x).t, /rápido/);
  assert.doesNotMatch(recomendar({ ...x, mini: true, miniPrimera: true }).t, /rápido/);
  assert.match(recomendar({ ...x, va: 'quieto', mini: true }).d, /ya comes poco/);
});
