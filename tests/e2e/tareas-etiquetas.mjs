// Recorrido de 🏷️ etiquetas propias en ✅ Tareas: crear una, agregar en ella, pasar otra tarea, deshacer, renombrar,
// marcar hecha, borrar la etiqueta (sus tareas vuelven a Por hacer) y que nada se salga en celular chico.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/tareas-etiquetas.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';

export default async (p) => {
  const a = ayudas(p, 'Etiquetas de tareas'), { paso, falla } = a;
  const rec = async () => (await p.estado()).recordatorios;
  const tarea = async (n) => (await rec()).lista.find((x) => x.nombre === n);
  const seSale = () => p.ev(`(()=>{const v=document.getElementById('vista'),d=document.documentElement;return v.scrollWidth>v.clientWidth+1||d.scrollWidth>d.clientWidth+1||[...document.querySelectorAll('#rec-tareas *')].some(x=>x.getBoundingClientRect().right>innerWidth+1)})()`);
  const medir = async (donde) => falla(!(await seSale()), 'en ' + donde + ' algo se sale de la pantalla');
  const agregar = async (n) => { await a.escribir('#tarea-texto', n); await p.tocar('[data-t=tarea-agregar]'); await a.dormir(400); };
  const crear = async (n) => { await a.escribir('#etiqueta-texto', n); await p.tocar('[data-t=etiqueta-crear]'); await a.dormir(400); };

  await p.computador();
  await p.ir('recordatorios');
  await a.esperar('#vista h1');
  await p.tocar('[data-t=acceso-tareas]');
  await a.esperar('#tarea-texto');
  await agregar('Tarea suelta');

  await p.tocar('[data-t=tareas-nueva]');
  await a.esperar('#etiqueta-texto');
  await crear('hechas');
  falla(!((await rec()).etiquetasTareas || []).length, 'dejó repetir el nombre Hechas');
  await crear('Esperando');
  const et = (await rec()).etiquetasTareas[0];
  falla(et && et.nombre === 'Esperando', 'no creó la etiqueta');
  await a.esperar('[data-t=etiqueta-editor]');
  await agregar('Tarea en espera');
  falla((await tarea('Tarea en espera')).etiqueta === et.id, 'lo agregado en la etiqueta no quedó en ella');
  await paso('etiqueta');
  await p.foto('etiqueta-pc');

  const suelta = await tarea('Tarea suelta');
  await p.tocar('[data-t=tareas-pendientes]');
  await a.tocarTexto('Editar: Tarea suelta');
  await p.tocar(`[data-accion=tarea-etiqueta][data-id="${suelta.id}"]`);
  await a.dormir(400);
  falla((await tarea('Tarea suelta')).etiqueta === et.id, 'no pasó a la etiqueta');
  await a.tocarTexto('Deshacer');
  await a.dormir(400);
  falla(!(await tarea('Tarea suelta')).etiqueta, 'Deshacer no la devolvió');

  await p.recargar();
  await a.esperar('#vista h1');
  if (!(await p.cuantos('#tarea-texto'))) await p.tocar('[data-t=acceso-tareas]');
  await a.esperar(`[data-t="tareas-${et.id}"]`);
  await p.tocar(`[data-t="tareas-${et.id}"]`);
  await a.escribir('#etiqueta-nombre', 'WWWWWWWWWWWWWWWWWWWWWWWW');
  await p.tocar('#tarea-texto');
  await a.dormir(400);
  falla((await rec()).etiquetasTareas[0].nombre.startsWith('WWW'), 'no cambió el nombre');
  await medir('el computador');
  await a.tocarTexto('Editar: Tarea en espera');
  await p.celular();
  await a.dormir(250);
  await medir('el celular');
  await p.foto('etiqueta-celular');
  await p.pantalla(320, 700, true);
  await a.dormir(250);
  await p.tocar('[data-t=tareas-nueva]');
  await a.esperar('#etiqueta-texto');
  await medir('el celular chico');
  await p.foto('etiqueta-320');
  await p.computador();
  await a.dormir(250);

  await p.tocar(`[data-accion=etiqueta-borrar][data-id="${et.id}"]`);
  await a.dormir(400);
  falla(!(await rec()).etiquetasTareas.length && !(await tarea('Tarea en espera')).etiqueta, 'no borró la etiqueta o perdió la tarea');
  falla(await p.cuantos(`[data-tarea-id="${(await tarea('Tarea en espera')).id}"]`) === 1, 'la tarea no volvió a Por hacer');
  await a.tocarTexto('Deshacer');
  await a.dormir(400);
  falla((await tarea('Tarea en espera')).etiqueta === et.id, 'Deshacer no recuperó la etiqueta');
  await p.tocar(`[data-t="tareas-${et.id}"]`);
  await p.tocar(`[data-accion=tarea-hecha][data-id="${(await tarea('Tarea en espera')).id}"]`);
  await a.dormir(400);
  const hecha = await tarea('Tarea en espera');
  falla(hecha.hechos.length === 1 && !hecha.etiqueta, 'el círculo no la marcó hecha');
  await paso('final');
};
