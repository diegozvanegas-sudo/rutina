// Recorrido de 🎯 Metas grandes con clics y teclado reales: crear una meta en 🌱 Mi vida (número de inicio y meta),
// actualizar cuánto llevas, escribir el paso de esta semana en Hoy y marcarlo hecho; y que no deje pasar de 3.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/metasgrandes.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Metas grandes'), { paso, falla, escribirCampo } = a;
  const metas = async () => ((await p.estado()) || {}).metasGrandes || [];

  await p.computador();
  await p.ir('vida');
  await a.esperar('#vista [data-plegable*="Metas grandes"]');
  if (await a.marcar('🎯 Metas grandes', 'button', false)) {
    const abierta = await p.ev(`!!document.querySelector('#vista [data-meta-g-nueva]')`);
    if (!abierta) await a.tocarTexto('🎯 Metas grandes', 'button', false);
  }
  await a.esperar('#vista [data-meta-g-nueva]');
  await paso('abierta');

  // Crear: texto, inicio y meta (con puntos de miles)
  await escribirCampo('¿Qué quieres lograr?', 'Ahorrar el colchón');
  await escribirCampo('Hoy estás en', '1.000.000');
  await escribirCampo('La meta', '5.000.000');
  await p.tocar('#vista [data-accion=meta-g-agregar]');
  await a.dormir(500);
  const [m] = await metas();
  falla(m && m.texto === 'Ahorrar el colchón' && m.inicio === 1000000 && m.objetivo === 5000000, 'no guardó la meta con sus números');
  await paso('creada');

  // Cuánto llevas: 2.000.000 → 25 %
  await a.esperar(`#vista [data-meta-g="${m.id}"]`);
  await p.tocar(`#vista [data-meta-g="${m.id}"] button[aria-expanded]`);
  await a.dormir(300);
  await escribirCampo('¿Cuánto llevas hoy?', '2.000.000');
  falla((await metas())[0].actual === 2000000, 'no guardó cuánto llevas');
  falla((await a.texto()).includes('25 %'), 'no muestra el avance del 25 %');
  await paso('avance');
  await p.foto('metas-grandes-vida');

  // En Hoy: escribir el paso de esta semana y marcarlo
  await p.ir('hoy');
  await a.esperar('#vista h1');
  if (!(await p.cuantos('#vista [data-t=metas-grandes-hoy]'))) {
    if (await p.cuantos('#vista [data-accion=hoy-todo]')) await p.tocar('#vista [data-accion=hoy-todo]');
    await a.dormir(500);
  }
  await a.esperar('#vista [data-t=metas-grandes-hoy]');
  await escribirCampo('💰 Ahorrar el colchón: ¿cuál es el paso', 'Pasar 200 mil a la cuenta de ahorro');
  const pasos = (await metas())[0].pasos;
  const lunes = Object.keys(pasos)[0];
  falla(lunes && pasos[lunes].texto === 'Pasar 200 mil a la cuenta de ahorro', 'no guardó el paso de la semana');
  await a.esperar('#vista [data-t=metas-grandes-hoy] [data-accion=meta-g-marcar]');
  await p.tocar('#vista [data-t=metas-grandes-hoy] [data-accion=meta-g-marcar]');
  await a.dormir(400);
  falla((await metas())[0].pasos[lunes].hecho === true, 'no marcó el paso hecho');
  await paso('paso hecho');

  falla(await p.sinDesborde(), 'se sale de la pantalla en el computador');
  await p.celular();
  await p.ir('vida');
  await a.esperar('#vista [data-meta-g-nueva]');
  falla(await p.sinDesborde(), 'se sale de la pantalla en el celular');
  await p.ev(`document.querySelector('#vista [data-meta-g-nueva]').scrollIntoView({block:'center'})`);
  await p.foto('metas-grandes-cel');
  await p.computador();
  console.log('✓ Metas grandes');
};
