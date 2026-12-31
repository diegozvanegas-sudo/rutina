// Recorrido de 🎯 Metas del día con clics y teclado reales: agua (+250, +500, −), pasos, calorías fuera del plan y
// sumar una comida, minutos de pantalla, lectura (cronómetro y +5 min) y el historial de 7 y 30 días.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/metas.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { iso } from '../../src/fechas.js';

export default async (p) => {
  const a = ayudas(p, 'Metas'), { paso, falla, tocarTexto, escribirCampo } = a;
  const metas = async () => ((((await p.estado()) || {}).dias || {})[iso()] || {}).metas || {};
  const hay = (t) => a.marcar(t, 'label, button', false);

  await p.computador();
  await p.ir('metas');
  await a.esperar('#vista h1');
  await paso('metas');

  await tocarTexto('+250 ml');
  await tocarTexto('+500 ml');
  await tocarTexto('Quitar 250 ml');
  falla((await metas()).agua === 500, 'el agua quedó mal: ' + (await metas()).agua);
  await paso('agua');

  await escribirCampo('Pasos de hoy', '8000');
  falla((await metas()).pasos === 8000, 'no guardó los pasos');
  if (await hay('Fuera del plan')) {
    await escribirCampo('Fuera del plan', '300');
    await escribirCampo('Sumar comida', '200');
    falla((await metas()).calorias === 500, 'las calorías quedaron mal: ' + (await metas()).calorias);
    await paso('calorías');
  }
  if (await hay('Minutos de redes')) {
    await escribirCampo('Minutos de redes', '90');
    falla((await metas()).pantalla === 90, 'no guardó la pantalla');
    await paso('pantalla');
  }
  if (await hay('+5 min')) {
    await tocarTexto('+5 min');
    falla((await metas()).lectura === 5, 'no sumó la lectura');
    await tocarTexto('Leer', 'button', false);
    await a.dormir(1300);
    await tocarTexto('⏸ Pausa', 'button', false);
    const c = ((((await p.estado()).dias || {})[iso()] || {}).crono || {}).lectura;
    falla(c && !c.inicio && c.acumulado >= 1, 'el cronómetro de lectura no contó: ' + JSON.stringify(c));
  }

  // 🎯 Esta semana: los pasos de hoy (8.000) no llegan a 10.000; con 10.000 sí, y se cambia la meta de entrenos
  const fila = (k) => p.ev(`(document.querySelector('[data-meta-semana="${k}"]') || {}).innerText || ''`);
  const pasosAntes = parseInt((/(\d+) \/ 7/.exec(await fila('pasos')) || [])[1], 10);
  await escribirCampo('Pasos de hoy', '10000');
  await a.dormir(300);
  falla((await fila('pasos')).includes((pasosAntes + 1) + ' / 7'), 'la semana no sumó los pasos de hoy: ' + (await fila('pasos')));
  falla((await fila('entrenos')).includes('/ 5'), 'la meta de entrenos no es 5: ' + (await fila('entrenos')));
  await tocarTexto('✏️ Cambiar mis metas');
  await a.dormir(400);
  await tocarTexto('Bajar 🏋️ Entrenos de fuerza (días)');
  await escribirCampo('🍽️ Calorías por día', '2000');
  await a.dormir(300);
  const ms = (await p.estado()).config.metasSemana || {};
  falla(ms.entrenos === 4 && ms.kcal === 2000, 'no guardó las metas de la semana: ' + JSON.stringify(ms));
  falla((await fila('entrenos')).includes('/ 4'), 'la fila no cambió a 4');
  await paso('metas de la semana');

  falla(await p.sinDesborde(), 'se sale de la pantalla en el computador');
  await p.foto('metas-pc');
  await p.celular();
  await p.ir('metas');
  await a.esperar('#vista h1');
  falla(await p.sinDesborde(), 'se sale de la pantalla en el celular');
  await p.foto('metas-cel');
  await p.ev('window.scrollBy(0, 800)');
  await p.foto('metas-cel-2');
  await p.computador();
  console.log('✓ Metas');
};
