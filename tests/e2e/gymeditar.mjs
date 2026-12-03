// Recorrido de ✏️ Editar este día en 🏋️ Gym: cambiar nombre y orden y agregar un ejercicio vale desde esta semana; la
// semana pasada se sigue viendo como se hizo (src/rutina-versiones.js) y los pesos siguen con el ejercicio renombrado.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/gymeditar.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';

export default async (p) => {
  const a = ayudas(p, 'Gym editar'), { paso, falla, tocarTexto } = a;
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); } };
  const sem = await sembrar(p, a, abrirGym);
  const DIA = 'Lun · Empuje + Bíceps', d3 = async () => (await p.estado()).rutina.find((d) => d.id === 'd3');
  const antes = (await d3()).ejercicios.map((x) => x.nombre), i = (await p.estado()).rutina.findIndex((d) => d.id === 'd3');
  const caja = '#vista [data-t=editar-dia]';

  await abrirGym(DIA);
  await tocarTexto('✏️ Editar este día');
  falla(await p.cuantos(caja) === 1, 'no se abrió ✏️ Editar este día');
  falla((await a.texto()).includes('Vale desde esta semana'), 'no dice desde cuándo vale el cambio');
  await p.foto('gym-editar-pc');

  // Cambiar el nombre del primero
  await a.escribir(caja + ' input[data-ruta="rutina.' + i + '.ejercicios.0.nombre"]', 'Press nuevo');
  await a.salir();
  falla((await d3()).ejercicios[0].nombre === 'Press nuevo', 'no cambió el nombre');
  const v = (await p.estado()).rutinaVersiones || [];
  falla(v.length === 1 && v[0].hasta === sem - 1, 'no guardó la rutina de antes: ' + JSON.stringify(v.map((x) => x.hasta)));
  // Bajarlo un puesto
  await p.ev(`document.querySelector('${caja} [aria-label="Más opciones de Press nuevo"]').click()`);
  await a.dormir(400);
  await p.ev(`document.querySelector('${caja} [aria-label=Bajar]').click()`);
  await a.dormir(400);
  falla((await d3()).ejercicios[1].nombre === 'Press nuevo', 'no bajó el ejercicio: ' + (await d3()).ejercicios.map((x) => x.nombre));
  // Agregar uno
  await a.escribir('#ed-nuevo-nombre', 'Fondos en paralelas');
  await a.escribir('#ed-nuevo-esquema', '3×8-12');
  await p.ev(`document.querySelector('${caja} [data-accion=ed-ej-agregar]').click()`);
  await a.dormir(500);
  const ahora = (await d3()).ejercicios.map((x) => x.nombre);
  falla(ahora[ahora.length - 1] === 'Fondos en paralelas', 'no agregó el ejercicio: ' + ahora);
  falla(((await p.estado()).rutinaVersiones || []).length === 1, 'guardó más de una copia en la misma semana');
  await paso('editar desde el gym');

  // La semana pasada sigue como se hizo
  await p.poner('[aria-label=Semana]', String(sem - 1));
  await a.dormir(500);
  await tocarTexto(DIA);
  await a.dormir(600);
  const t = await a.texto();
  falla(await p.cuantos('#vista [data-t=rutina-de-esa-semana]') === 1, 'no avisó que la rutina cambió después');
  falla(t.includes('«' + antes[0] + '» ahora es «Press nuevo»'), 'el aviso no dice el nombre nuevo');
  falla(!t.includes('Fondos en paralelas') || t.includes('agregaste Fondos en paralelas'), 'la semana pasada muestra el ejercicio nuevo');
  const titulos = await p.ev(`JSON.stringify([...document.querySelectorAll('#vista article b, #vista article h3')].map((x) => x.textContent))`);
  const primero = JSON.parse(titulos).findIndex((x) => x.includes(antes[0])), segundo = JSON.parse(titulos).findIndex((x) => x.includes(antes[1]));
  falla(primero >= 0 && (segundo < 0 || primero < segundo), 'la semana pasada no tiene el nombre y el orden de antes: ' + titulos);
  falla(await p.cuantos('#vista [data-t=editar-dia]') === 0, 'en una semana pasada deja editar');
  await p.foto('gym-semana-pasada-pc');
  await paso('semana pasada igual');

  // Esta semana: el renombrado sigue con sus pesos (historial por id)
  await p.poner('[aria-label=Semana]', String(sem));
  await a.dormir(500);
  await tocarTexto(DIA);
  await a.dormir(600);
  falla((await a.texto()).includes('Press nuevo'), 'esta semana no muestra el nombre nuevo');

  await p.celular();
  if (!(await p.cuantos(caja))) await tocarTexto('✏️ Editar este día');
  await a.dormir(400);
  falla(await p.cuantos(caja) === 1, 'en el celular no se abre ✏️ Editar este día');
  await p.ev(`document.querySelector('${caja}').scrollIntoView()`);
  falla(await p.sinDesborde(), 'editar el día se desborda en el celular');
  await p.foto('gym-editar-cel');
  await p.computador();
  console.log('✓ Gym editar');
};
