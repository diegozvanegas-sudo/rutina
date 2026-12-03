import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contextoUsuario, textoContexto, edadDe } from '../src/contexto.js';
import { sumarDias } from '../src/fechas.js';

// Perfiles ficticios (solo para las pruebas: nunca datos reales)
const HOY = '2026-12-03';
const base = () => ({ rutina: [], semanas: {}, dias: {}, config: {}, dieta: { config: {} } });
const dias = (est, n, f) => { for (let i = 0; i < n; i++) f((est.dias[sumarDias(HOY, -i)] ??= {}), i); };

const principianteVolumen = () => {
  const est = base();
  est.config.deportista = { nacimiento: '2004-06-10', sexo: 'H', experiencia: 0.5, objetivo: 'musculo', lesiones: '', lugar: 'gym' };
  est.dieta.config = { estatura: 172, meta: 70 };
  dias(est, 10, (d, i) => { d.peso = 64 + (10 - i) * 0.03; d.sueno = { acoste: '22:30', levante: '06:30' }; d.metas = { pasos: 9000 }; });
  return est;
};
const incompleto = () => base();
const avanzadoCorteFatiga = () => {
  const est = principianteVolumen();
  est.config.deportista = { nacimiento: '1990-01-20', sexo: 'M', experiencia: 8, objetivo: 'grasa', lesiones: 'hombro derecho', lugar: 'mixto' };
  dias(est, 7, (d) => { d.sueno = { acoste: '01:00', levante: '06:00' }; });
  est.dias[sumarDias(HOY, -2)].molestias = { 'Press militar': 2 };
  est.dias[HOY].listo = { energia: 1, estres: 3, dolor: 3, motivacion: 1 };
  return est;
};
const regresoTrasPausa = () => {
  const est = principianteVolumen();
  for (const f of Object.keys(est.dias)) delete est.dias[f].peso;
  est.dias['2026-10-01'] = { peso: 75 };
  return est;
};
const futbolYFuerza = () => {
  const est = principianteVolumen();
  est.config.futbol = [3, 5];
  est.dias[sumarDias(HOY, -1)].partido = { minutos: 90, rpe: 8 };
  est.dias[sumarDias(HOY, -6)].partido = { minutos: 60, rpe: 7 };
  return est;
};

test('edad desde la fecha de nacimiento (cumple o no este año)', () => {
  assert.equal(edadDe('2000-12-03', HOY), 26);
  assert.equal(edadDe('2000-12-04', HOY), 25);
  assert.equal(edadDe('', HOY), null);
});

test('registros incompletos: todo marcado como falta y la calidad lo pide en orden', () => {
  const c = contextoUsuario(incompleto(), HOY);
  assert.equal(c.estado.peso.de, 'falta');
  assert.equal(c.perfil.objetivo.de, 'falta');
  assert.equal(c.calidad.faltan[0].ruta, 'estado.peso');
  assert.ok(c.calidad.puntaje < 20, String(c.calidad.puntaje));
  const t = textoContexto(c).join('\n');
  assert.match(t, /Faltan/);
  assert.match(t, /- estado\.peso/);
});

test('principiante en volumen: perfil registrado, peso calculado y fase de faseDe', () => {
  const c = contextoUsuario(principianteVolumen(), HOY, { fase: { fase: 'volumen', ritmo: 0.2, gkg: 1.9, tope: 3 } });
  assert.deepEqual(c.perfil.edad, { v: 22, de: 'registrado' });
  assert.equal(c.estado.peso.de, 'calculado');
  assert.equal(c.estado.peso.dias, 0);
  assert.equal(c.estado.fase.v, 'volumen');
  assert.equal(c.nutricion.proteinaGkg.v, 1.9);
  assert.equal(c.actividad.pasos.v, 9000);
  assert.equal(c.recuperacion.sueno.v.horas, 8);
  assert.ok(c.calidad.puntaje >= 80, String(c.calidad.puntaje));
  const json = JSON.parse(textoContexto(c)[2]);
  assert.equal(json.perfil.objetivo.valor, 'musculo');
  assert.equal(json.perfil.lesiones.valor, 'ninguna');
  assert.equal(json.estado.peso.fuente, 'calculado');
});

test('avanzado en corte con fatiga: sueño corto, molestia y cómo llega hoy', () => {
  const c = contextoUsuario(avanzadoCorteFatiga(), HOY, { fase: { fase: 'corte', ritmo: -0.4, gkg: 1.4, tope: 0 } });
  assert.equal(c.recuperacion.sueno.v.horas, 5);
  assert.equal(c.recuperacion.molestias.v[0].que, 'Press militar');
  assert.deepEqual(c.recuperacion.hoy.v, { energia: 1, estres: 3, dolor: 3, motivacion: 1 });
  assert.equal(c.perfil.lesiones.v, 'hombro derecho');
});

test('regreso tras una pausa: el peso viejo se marca y se pide pesarse', () => {
  const c = contextoUsuario(regresoTrasPausa(), HOY);
  assert.equal(c.estado.peso.dias, 63);
  assert.match(c.calidad.viejos[0].texto, /hace 63 días/);
});

test('fútbol y fuerza: cuenta los partidos de la ventana', () => {
  const c = contextoUsuario(futbolYFuerza(), HOY);
  assert.deepEqual(c.actividad.futbol.v, { partidos: 2, minutos: 150, dias: 14 });
  assert.equal(c.actividad.futbol.dias, 1);
  const s = contextoUsuario(futbolYFuerza(), HOY, { tipo: 'semana' });
  assert.equal(s.actividad.futbol.v.dias, 28);
});
