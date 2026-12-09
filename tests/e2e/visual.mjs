// Recorrido de lo visual del Analizador: ✅ informe de la sesión al completar el día, 📈 historial del ejercicio con
// filtros (4 sem … Todo), 🗺️ mapa muscular (tocar un músculo) y 📅 año deportivo en 📈 Progreso. Celular a 320 px.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/visual.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';
import { iso } from '../../src/fechas.js';

export default async (p) => {
  const a = ayudas(p, 'Visual'), { paso, falla, tocarTexto } = a;
  // Con el entreno de hoy el día abre en 🎯 modo Entrenando o 🏁 Listo (lo prueba gymfoco.mjs): aquí se pasa a la lista entera
  const verTodo = async () => { if (await p.cuantos('[data-t=foco]')) { await tocarTexto('☰ Ver todo', 'button', false); await a.dormir(300); } };
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); await verTodo(); } };
  const sem = await sembrar(p, a, abrirGym), DIA = 'Lun · Empuje + Bíceps';
  // Esta semana el día completo (todas las series en el tope del rango) y hoy entrenado
  await p.ev(`(()=>{
    const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')), s=JSON.parse(localStorage[k]), S=${sem};
    const d=s.rutina.find(x=>x.id==='d3'), w=(s.semanas[S] ??= {});
    for (const ej of d.ejercicios) for (const f of ej.filas) if (f.unidad!=='s') w[f.id]={peso:'70',unidad:'kg',reps:Array(f.series||1).fill(f.max||12).join(' ')};
    (s.dias[${JSON.stringify(iso())}] ??= {}).entreno={dia:'d3',inicio:Date.now()-3600000,ultimo:Date.now(),n:20};
    localStorage[k]=JSON.stringify(s)})()`);
  await p.recargar();
  await p.computador();
  await abrirGym(DIA);

  // ✅ Informe de la sesión
  falla(await p.cuantos('#vista [data-t=informe-sesion]') === 1, 'no salió el informe de la sesión');
  const inf = await p.ev(`document.querySelector('#vista [data-t=informe-sesion]').textContent`);
  falla(inf.includes('Series') && inf.includes('Récords') && inf.includes('Copiar para Claude'), 'el informe no tiene sus cifras: ' + inf);
  await p.ev(`document.querySelector('#vista [data-t=informe-sesion]').scrollIntoView({block:'center'})`);
  await p.foto('visual-informe-pc');
  await paso('informe');

  // 📈 Historial con filtros
  await p.ev(`document.querySelector('#vista article[data-ancla^="ej-d3-1"] [aria-expanded=false]')?.click()`);
  await a.dormir(500);
  await tocarTexto('📈 Historial', 'summary, button, [role=button]', false);
  await a.dormir(500);
  falla(await p.cuantos('#vista [data-t=historial-ej]') >= 1, 'no abrió el historial');
  const puntos = () => p.ev(`document.querySelector('#vista [data-t=historial-ej] svg') ? document.querySelectorAll('#vista [data-t=historial-ej] svg')[0].querySelectorAll('rect.zona').length : 0`);
  await tocarTexto('Todo');
  await a.dormir(300);
  const todo = await puntos();
  await tocarTexto('4 sem');
  await a.dormir(300);
  const cuatro = await puntos();
  falla(todo >= 2 && cuatro >= 1 && cuatro <= todo && cuatro <= 4, 'los filtros no recortan: todo ' + todo + ', 4 sem ' + cuatro);
  await p.foto('visual-historial-pc');
  await paso('historial');

  // 🗺️ Mapa muscular y 📅 año deportivo en Progreso
  await p.ir('progreso');
  await a.esperar('#vista [data-t=tablero]');
  // Abre las tarjetas que estén cerradas (otra prueba pudo dejarlas abiertas: la app lo recuerda)
  await p.ev(`document.querySelectorAll('#vista [data-plegable][data-estado=cerrada] [data-t=plegar]').forEach((b) => b.click())`);
  await a.dormir(400);
  falla(await p.cuantos('#vista [data-t=mapa-muscular] [data-zona][role=button]') >= 3, 'el mapa no tiene músculos para tocar');
  await p.ev(`document.querySelector('#vista [data-t=mapa-muscular] [data-zona=pecho]').scrollIntoView({block:'center'})`);
  await a.dormir(300);
  await p.tocar('#vista [data-t=mapa-muscular] [data-zona=pecho][role=button]');
  await a.dormir(300);
  falla((await p.ev(`document.querySelector('#vista [data-t=mapa-detalle]').textContent`)).includes('Pecho'), 'tocar el pecho no muestra su detalle');
  await p.ev(`document.querySelector('#vista [data-t=mapa-muscular]').scrollIntoView({block:'center'})`);
  await p.foto('visual-mapa-pc');
  falla(await p.cuantos('#vista [data-t=ano-deportivo] svg') === 1, 'no está el año deportivo');
  falla((await a.texto()).includes('días de gym'), 'el año no dice cuántos días de gym');
  await paso('mapa y año');

  await p.celular();
  await a.dormir(500);
  falla(await p.sinDesborde(), 'Progreso se desborda en el celular');
  await p.ev(`document.querySelector('#vista [data-t=mapa-muscular]').scrollIntoView({block:'center'})`);
  await p.foto('visual-mapa-cel');
  await abrirGym(DIA);
  falla(await p.sinDesborde(), 'el día del gym se desborda en el celular');
  await p.ev(`document.querySelector('#vista [data-t=informe-sesion]').scrollIntoView({block:'center'})`);
  await p.foto('visual-informe-cel');
  await p.computador();
  console.log('✓ Visual');
};
