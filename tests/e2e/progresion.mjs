// Recorrido de 🎚️ progresar sin locuras (src/progresion.js): en corte sube 1 ejercicio por sesión y en volumen 3 (lo
// principal primero; los demás repiten el peso y suman 1 rep), el ✓ del plan de articulaciones y la carga por
// articulación en la 🧭 revisión de la semana.
//   node .claude/skills/probar-rutina/scripts/probar.mjs tests/e2e/progresion.mjs <carpeta de capturas>
import { ayudas } from './ayudas.mjs';
import { sembrar } from './gym.mjs';
import { iso } from '../../src/fechas.js';

export default async (p) => {
  const a = ayudas(p, 'Progresión'), { paso, falla, tocarTexto } = a;
  const abrirGym = async (dia) => { await p.ir('gym'); await a.esperar('#vista h1'); await a.dormir(400); if (dia) { await tocarTexto(dia); await a.dormir(700); } };
  const sem = await sembrar(p, a, abrirGym), DIA = 'Lun · Empuje + Bíceps';
  // La semana actual sin series de este día (otro recorrido pudo hacerlo antes) y la semana pasada: todos los ejercicios de Empuje + Bíceps en el tope de su rango (todos tocarían subir)
  const meta = async (m) => {
    await p.ev(`(()=>{
      const k=Object.keys(localStorage).find(k=>k.startsWith('rutina_v1')), s=JSON.parse(localStorage[k]), S=${sem};
      const d=s.rutina.find(x=>x.id==='d3'), w=(s.semanas[S-1] ??= {});
      for (const ej of d.ejercicios) for (const f of ej.filas) if (s.semanas[S]) delete s.semanas[S][f.id];
      for (const ej of d.ejercicios) for (const f of ej.filas) if (f.unidad!=='s') w[f.id]={peso:'40',unidad:'kg',reps:Array(f.series||1).fill(f.max||12).join(' ')};
      s.dieta.config.meta=${m}; localStorage[k]=JSON.stringify(s)})()`);
    await p.recargar();
    await abrirGym(DIA);
  };
  const subenHoy = async () => Number(((await p.ev(`document.querySelector('#vista [data-t=toca-subir] b')?.textContent`)) || '').match(/\d+/)?.[0] || 0);

  // 🔥 Corte (meta 65 kg, pesas 72): sube solo 1
  await meta(65);
  falla(await p.cuantos('#vista [data-t=tope-subidas]') === 1, 'no dice el tope de subidas');
  const t = await p.ev(`document.querySelector('#vista [data-t=tope-subidas]').textContent`);
  falla(t.includes('Corte') && t.includes('máximo 1'), 'en corte no limita a 1: ' + t);
  falla(await subenHoy() === 1, 'en corte suben ' + await subenHoy());
  const badges = ((await a.texto()).match(/⬆ Sube/g) || []).length;
  falla(badges <= 1, 'en corte salen ' + badges + ' ejercicios con ⬆ Sube');
  await p.foto('progresion-corte-pc');
  await paso('corte: sube 1');

  // 🌱 Volumen (meta 80 kg): suben 3
  await meta(80);
  const t2 = await p.ev(`document.querySelector('#vista [data-t=tope-subidas]').textContent`);
  falla(t2.includes('Volumen') && t2.includes('máximo 3'), 'en volumen no deja 3: ' + t2);
  falla(await subenHoy() === 3, 'en volumen suben ' + await subenHoy());
  await paso('volumen: suben 3');

  // 🛡️ Plan de articulaciones: ✓ Hecho
  await p.tocar('#vista [data-plegable*="Cuida tus articulaciones"] [data-t=plegar]');
  await a.dormir(300);
  falla(await p.cuantos('#vista [data-t=cuidado-hecho]') >= 1, 'no salió el ✓ de Cuida tus articulaciones');
  await p.ev(`document.querySelector('#vista [data-t=cuidado-hecho]').click()`);
  await a.dormir(400);
  const hecho = (((await p.estado()).dias || {})[iso()] || {}).cuidado || [];
  falla(hecho.length === 1, 'no guardó el ✓: ' + JSON.stringify(hecho));
  falla((await p.ev(`document.querySelector('#vista [data-t=cuidado-semana]').textContent`)).includes('1/3'), 'no cuenta la semana');
  await paso('plan de articulaciones');

  // 🦴 Carga por articulación en la revisión de la semana pasada (tiene series)
  await p.poner('[aria-label=Semana]', String(sem - 1));
  await a.dormir(500);
  await tocarTexto('📊 Resumen');
  await a.dormir(600);
  falla(await p.cuantos('#vista [data-t=revision-carga]') === 1, 'no salió la carga por articulación');
  falla((await p.ev(`document.querySelector('#vista [data-t=revision-carga]').textContent`)).includes('Codo'), 'la carga no tiene el codo');
  await p.foto('progresion-carga-pc');
  await paso('carga por articulación');

  await p.celular();
  await p.poner('[aria-label=Semana]', String(sem));
  await a.dormir(400);
  await tocarTexto(DIA);
  await a.dormir(600);
  falla(await p.sinDesborde(), 'el día se desborda en el celular');
  await p.ev(`document.querySelector('#vista [data-t=cuida-articulaciones]')?.scrollIntoView()`);
  await p.foto('progresion-cuidado-cel');
  await p.computador();
  console.log('✓ Progresión');
};
