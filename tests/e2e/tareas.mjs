// Recorrido de ✅ Tareas: crear una, pasarla a Haciéndolo, verla en el medio y marcarla hecha con el círculo.
// En computador, celular y celular chico un nombre largo sin espacios no se sale de la pantalla.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/tareas.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';

const LARGO = 'Revisar https://ejemplo.com/ruta-muy-larga-sin-espacios-que-no-debe-salirse';

export default async (p) => {
  const a = ayudas(p, 'Tareas'), { paso, falla } = a;
  const tarea = async () => ((await p.estado()).recordatorios.lista || []).find((x) => x.nombre && x.nombre.includes('ruta-muy-larga'));
  const seSale = () => p.ev(`(()=>{const v=document.getElementById('vista');const d=document.documentElement;return !!((v&&v.scrollWidth>v.clientWidth+1)||d.scrollWidth>d.clientWidth+1)})()`);
  const medir = async (donde) => { falla(!(await seSale()), 'en ' + donde + ' algo se sale de la pantalla'); };

  await p.computador();
  await p.ir('recordatorios');
  await a.esperar('#vista h1');
  await p.tocar('[data-t=acceso-tareas]');
  await a.esperar('#tarea-texto');
  await a.escribir('#tarea-texto', LARGO);
  await p.tocar('[data-t=tarea-agregar]');
  await a.dormir(400);
  const creada = await tarea();
  falla(!!creada && creada.haciendo !== true && !(creada.hechos || []).length, 'no quedó en Por hacer: ' + JSON.stringify(creada && { nombre: creada.nombre, haciendo: creada.haciendo }));
  await a.esperar('[data-t=tarea-empezar][data-id="' + creada.id + '"]');
  await medir('Por hacer en el computador');
  await p.celular();
  await a.dormir(250);
  await medir('Por hacer en el celular');
  await p.pantalla(320, 700, true);
  await a.dormir(250);
  await medir('Por hacer en el celular chico');
  await p.tocar('[data-t=tarea-empezar][data-id="' + creada.id + '"]');
  await a.dormir(400);
  falla((await tarea()).haciendo === true, 'no pasó a Haciéndolo');
  falla(await p.cuantos('[data-tarea-id="' + creada.id + '"]') === 0, 'siguió en la lista de Por hacer');
  await p.tocar('[data-t=tareas-haciendo]');
  await a.esperar('[data-tarea-id="' + creada.id + '"]');
  falla((await a.texto()).includes('La estás haciendo'), 'no dice que la está haciendo');
  await medir('el computador');
  await paso('haciendo');

  await p.celular();
  await a.dormir(250);
  await medir('el celular');
  await p.pantalla(320, 700, true);
  await a.dormir(250);
  await medir('el celular chico');
  await paso('320');

  await p.tocar('[data-tarea-id="' + creada.id + '"] [data-accion=tarea-hecha]');
  await a.dormir(400);
  const hecha = await tarea();
  falla(hecha.hechos.length === 1 && hecha.haciendo !== true, 'el círculo no la marcó hecha');
  await p.tocar('[data-t=tareas-hechas]');
  await a.esperar('[data-tarea-id="' + creada.id + '"]');
  await medir('Hechas');
  await paso('hecha');
};
