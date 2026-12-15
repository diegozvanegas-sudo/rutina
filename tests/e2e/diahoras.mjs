// Recorrido de 🗓️ Mi día por horas (tarjeta de Hoy) con clics reales: abrir todo el día, mover el almuerzo 15 minutos con
// ＋, quitarlo del día y volver a ponerlo.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/diahoras.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Mi día por horas'), { paso, falla } = a;
  const dia = async () => (((await p.estado()) || {}).config || {}).dia || {};

  await p.computador();
  await p.ir('hoy');
  await a.esperar('#vista h1');
  if (!(await p.cuantos('#vista [data-t=dia-horas]'))) {
    if (await p.cuantos('#vista [data-accion=hoy-todo]')) await p.tocar('#vista [data-accion=hoy-todo]');
    await a.dormir(500);
  }
  await a.esperar('#vista [data-t=dia-horas]');
  falla((await p.cuantos('#vista [data-t=dia-horas] [data-bloque]')) >= 1, 'no muestra bloques del día');
  await paso('tarjeta');

  // Todo el día y mover el almuerzo (12:30 → 12:45)
  if (await p.cuantos('#vista [data-t=dia-todo]')) await p.tocar('#vista [data-t=dia-todo]');
  await a.esperar('#vista [data-bloque=almuerzo] button');
  await p.tocar('#vista [data-bloque=almuerzo] button');
  await a.esperar('#vista [data-bloque=almuerzo] [aria-label$="15 minutos después"]');
  await p.tocar('#vista [data-bloque=almuerzo] [aria-label$="15 minutos después"]');
  await a.dormir(400);
  falla(((await dia()).horas || {}).almuerzo === '12:45', 'no movió el almuerzo a las 12:45');
  await paso('movido');

  // Quitarlo y volver a ponerlo
  await a.esperar('#vista [data-bloque=almuerzo] [data-accion=dia-quitar]');
  await p.tocar('#vista [data-bloque=almuerzo] [data-accion=dia-quitar]');
  await a.dormir(400);
  falla(((await dia()).ocultos || {}).almuerzo === true, 'no quitó el almuerzo');
  falla(!(await p.cuantos('#vista [data-bloque=almuerzo]')), 'el almuerzo sigue en el día');
  if (!(await p.cuantos('#vista [data-accion=dia-poner]'))) await p.tocar('#vista [data-t=dia-todo]');
  await a.esperar('#vista [data-accion=dia-poner][data-k=almuerzo]');
  await p.tocar('#vista [data-accion=dia-poner][data-k=almuerzo]');
  await a.dormir(400);
  falla(!((await dia()).ocultos || {}).almuerzo, 'no volvió a poner el almuerzo');
  await paso('quitar y poner');

  falla(await p.sinDesborde(), 'se sale de la pantalla en el computador');
  await p.celular();
  await p.ir('hoy');
  await a.esperar('#vista [data-t=dia-horas]');
  falla(await p.sinDesborde(), 'se sale de la pantalla en el celular');
  await p.ev(`document.querySelector('#vista [data-t=dia-horas]').scrollIntoView({block:'center'})`);
  await p.foto('dia-horas-cel');
  await p.computador();
  console.log('✓ Mi día por horas');
};
